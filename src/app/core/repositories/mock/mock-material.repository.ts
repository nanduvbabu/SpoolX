import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { HeatStatus } from '../../enums/material.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { Page } from '../../models/common.model';
import {
  HeatKey,
  HeatNumber,
  HeatQuery,
  IssueMaterialDto,
  MaterialIssueRow,
  ReceiveMaterialDto,
} from '../../models/material.model';
import { Spool } from '../../models/spool.model';
import { generateId } from '../../utils/id.utils';
import { applyListQuery } from '../../utils/list-query.utils';
import { canIssueToSpool } from '../../utils/rules/material.rules';
import { MaterialRepository } from '../material.repository';
import { withLatency } from './mock-latency';
import { assertRule, audit, fail, MOCK_ACTOR, MockDb, now } from './mock-db';

@Injectable()
export class MockMaterialRepository extends MaterialRepository {
  private readonly db = inject(MockDb);

  list(query: HeatQuery): Observable<Page<HeatNumber>> {
    return withLatency(() =>
      applyListQuery(this.db.heats, query, ['heatNo', 'poNumber', 'supplier', 'mtcNo', 'location']),
    );
  }

  getById(id: string): Observable<HeatNumber> {
    return withLatency(() => this.find(id));
  }

  receive(dto: ReceiveMaterialDto): Observable<HeatNumber> {
    return withLatency(() => {
      this.assertNewHeat(dto);
      return this.insert(dto);
    });
  }

  listHeatKeys(): Observable<readonly HeatKey[]> {
    return withLatency(() => this.db.heats.map(({ heatNo, projectId }) => ({ heatNo, projectId })));
  }

  receiveMany(dtos: readonly ReceiveMaterialDto[]): Observable<number> {
    return withLatency(() => {
      const seen = new Set<string>();
      for (const dto of dtos) {
        const key = `${dto.projectId}|${dto.heatNo.toUpperCase()}`;
        if (seen.has(key)) {
          fail('CONFLICT', MESSAGES.materials.duplicateHeat);
        }
        seen.add(key);
        this.assertNewHeat(dto);
      }
      dtos.forEach((dto) => this.insert(dto));
      return dtos.length;
    });
  }

  private assertNewHeat(dto: ReceiveMaterialDto): void {
    const heatNo = dto.heatNo.toUpperCase();
    if (
      this.db.heats.some((h) => h.heatNo.toUpperCase() === heatNo && h.projectId === dto.projectId)
    ) {
      fail('CONFLICT', MESSAGES.materials.duplicateHeat);
    }
  }

  private insert(dto: ReceiveMaterialDto): HeatNumber {
    const heat: HeatNumber = {
      ...dto,
      ...audit(),
      issuedQuantity: 0,
      status: HeatStatus.PendingInspection,
      receivedAt: now(),
    };
    this.db.heats = [heat, ...this.db.heats];
    return heat;
  }

  setStatus(id: string, status: HeatStatus): Observable<HeatNumber> {
    return withLatency(() => this.patch(id, { status }));
  }

  listIssues(heatId: string): Observable<readonly MaterialIssueRow[]> {
    return withLatency(() =>
      this.db.issues
        .filter((i) => i.heatId === heatId)
        .map((i) => ({ ...i, spoolNo: this.db.spoolNo(i.spoolId) }))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)),
    );
  }

  eligibleSpools(heatId: string): Observable<readonly Spool[]> {
    return withLatency(() => {
      const heat = this.find(heatId);
      return this.db.spools.filter(
        (s) =>
          s.projectId === heat.projectId &&
          s.material === heat.grade &&
          (s.status === SpoolStatus.NotStarted || s.status === SpoolStatus.MaterialIssued),
      );
    });
  }

  issue(heatId: string, dto: IssueMaterialDto): Observable<HeatNumber> {
    return withLatency(() => {
      const heat = this.find(heatId);
      const spool = this.db.spool(dto.spoolId);
      assertRule(canIssueToSpool(heat, spool, dto.quantity));
      this.db.issues.push({
        id: generateId(),
        heatId,
        spoolId: spool.id,
        quantity: dto.quantity,
        issuedAt: now(),
        issuedBy: MOCK_ACTOR,
      });
      if (spool.status === SpoolStatus.NotStarted) {
        this.db.moveSpool(spool.id, SpoolStatus.MaterialIssued, `Heat ${heat.heatNo} issued.`);
      }
      return this.patch(heatId, { issuedQuantity: heat.issuedQuantity + dto.quantity });
    });
  }

  private find(id: string): HeatNumber {
    return this.db.heats.find((h) => h.id === id) ?? fail('NOT_FOUND', MESSAGES.materials.notFound);
  }

  private patch(id: string, patch: Partial<HeatNumber>): HeatNumber {
    const updated = { ...this.find(id), ...patch, updatedAt: now() };
    this.db.heats = this.db.heats.map((h) => (h.id === id ? updated : h));
    return updated;
  }
}
