import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { ShipmentStatus } from '../../enums/shipment-status.enum';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { Page } from '../../models/common.model';
import {
  CreateShipmentDto,
  Shipment,
  ShipmentQuery,
  ShipmentRow,
} from '../../models/shipment.model';
import { Spool } from '../../models/spool.model';
import { applyListQuery } from '../../utils/list-query.utils';
import {
  canAdvanceShipment,
  canShipSpool,
  nextShipmentStatus,
} from '../../utils/rules/dispatch.rules';
import { ShipmentRepository } from '../shipment.repository';
import { withLatency } from './mock-latency';
import { assertRule, audit, fail, MockDb, now } from './mock-db';

@Injectable()
export class MockShipmentRepository extends ShipmentRepository {
  private readonly db = inject(MockDb);

  list(query: ShipmentQuery): Observable<Page<ShipmentRow>> {
    return withLatency(() =>
      applyListQuery(
        this.db.shipments.map((s) => this.toRow(s)),
        query,
        ['shipmentNo', 'vehicleNo', 'driverName', 'destination'],
      ),
    );
  }

  getById(id: string): Observable<ShipmentRow> {
    return withLatency(() => this.toRow(this.find(id)));
  }

  listSpools(id: string): Observable<readonly Spool[]> {
    return withLatency(() => {
      const ids = new Set(this.find(id).spoolIds);
      return this.db.spools.filter((s) => ids.has(s.id));
    });
  }

  packedSpools(projectId: string): Observable<readonly Spool[]> {
    return withLatency(() => {
      const reserved = new Set(
        this.db.shipments
          .filter((s) => s.status === ShipmentStatus.Planned || s.status === ShipmentStatus.Loaded)
          .flatMap((s) => s.spoolIds),
      );
      return this.db.spools.filter(
        (s) => s.projectId === projectId && s.status === SpoolStatus.Packed && !reserved.has(s.id),
      );
    });
  }

  create(dto: CreateShipmentDto): Observable<ShipmentRow> {
    return withLatency(() => {
      if (!dto.spoolIds.length) {
        fail('VALIDATION', MESSAGES.dispatch.selectAtLeastOne);
      }
      dto.spoolIds.forEach((id) => assertRule(canShipSpool(this.db.spool(id))));
      const max = Math.max(
        100,
        ...this.db.shipments.map((s) => Number(s.shipmentNo.split('-')[1]) || 0),
      );
      const shipment: Shipment = {
        ...dto,
        ...audit(),
        shipmentNo: `SHP-${max + 1}`,
        status: ShipmentStatus.Planned,
      };
      this.db.shipments = [shipment, ...this.db.shipments];
      return this.toRow(shipment);
    });
  }

  advance(id: string): Observable<ShipmentRow> {
    return withLatency(() => {
      const current = this.find(id);
      assertRule(canAdvanceShipment(current.status));
      const next = nextShipmentStatus(current.status) ?? current.status;
      if (next === ShipmentStatus.Dispatched) {
        current.spoolIds.forEach((spoolId) => {
          assertRule(canShipSpool(this.db.spool(spoolId)));
          this.db.moveSpool(
            spoolId,
            SpoolStatus.Dispatched,
            `Dispatched on ${current.shipmentNo}.`,
          );
        });
      }
      const updated: Shipment = {
        ...current,
        status: next,
        dispatchedAt: next === ShipmentStatus.Dispatched ? now() : current.dispatchedAt,
        deliveredAt: next === ShipmentStatus.Delivered ? now() : current.deliveredAt,
        updatedAt: now(),
      };
      this.db.shipments = this.db.shipments.map((s) => (s.id === id ? updated : s));
      return this.toRow(updated);
    });
  }

  private find(id: string): Shipment {
    return (
      this.db.shipments.find((s) => s.id === id) ?? fail('NOT_FOUND', MESSAGES.dispatch.notFound)
    );
  }

  private toRow(shipment: Shipment): ShipmentRow {
    const ids = new Set(shipment.spoolIds);
    return {
      ...shipment,
      spoolCount: shipment.spoolIds.length,
      totalWeightKg: this.db.spools
        .filter((s) => ids.has(s.id))
        .reduce((sum, s) => sum + s.weightKg, 0),
    };
  }
}
