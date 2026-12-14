import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { NdtResult } from '../../enums/quality.enums';
import { Page } from '../../models/common.model';
import {
  CreateWelderDto,
  UpdateWelderDto,
  Welder,
  WelderQuery,
  WelderStats,
  Wps,
} from '../../models/welding.model';
import { applyListQuery } from '../../utils/list-query.utils';
import { WelderRepository } from '../welder.repository';
import { withLatency } from './mock-latency';
import { audit, fail, MockDb, now } from './mock-db';

@Injectable()
export class MockWelderRepository extends WelderRepository {
  private readonly db = inject(MockDb);

  list(query: WelderQuery): Observable<Page<Welder>> {
    return withLatency(() =>
      applyListQuery(this.db.welders, query, ['code', 'fullName', 'certificateNo', 'nationality']),
    );
  }

  listAll(): Observable<readonly Welder[]> {
    return withLatency(() => [...this.db.welders]);
  }

  getById(id: string): Observable<Welder> {
    return withLatency(() => this.find(id));
  }

  create(dto: CreateWelderDto): Observable<Welder> {
    return withLatency(() => {
      if (this.db.welders.some((w) => w.code === dto.code)) {
        fail('CONFLICT', MESSAGES.welders.duplicateCode);
      }
      const welder: Welder = { ...dto, ...audit() };
      this.db.welders = [welder, ...this.db.welders];
      return welder;
    });
  }

  update(id: string, dto: UpdateWelderDto): Observable<Welder> {
    return withLatency(() => {
      const current = this.find(id);
      if (
        dto.code &&
        dto.code !== current.code &&
        this.db.welders.some((w) => w.code === dto.code)
      ) {
        fail('CONFLICT', MESSAGES.welders.duplicateCode);
      }
      const updated: Welder = { ...current, ...dto, updatedAt: now() };
      this.db.welders = this.db.welders.map((w) => (w.id === id ? updated : w));
      return updated;
    });
  }

  stats(): Observable<readonly WelderStats[]> {
    return withLatency(() =>
      this.db.welders.map((welder) => {
        const joints = this.db.joints.filter((j) => j.welderCode === welder.code);
        const jointIds = new Set(joints.map((j) => j.id));
        const rejected = this.db.ndt.filter(
          (n) => jointIds.has(n.jointId) && n.result === NdtResult.Rejected,
        ).length;
        return {
          welderCode: welder.code,
          welds: joints.length,
          rejected,
          repairRatePercent: joints.length ? Math.round((rejected / joints.length) * 1000) / 10 : 0,
        };
      }),
    );
  }

  listWps(): Observable<readonly Wps[]> {
    return withLatency(() => [...this.db.wps]);
  }

  private find(id: string): Welder {
    return this.db.welders.find((w) => w.id === id) ?? fail('NOT_FOUND', MESSAGES.welders.notFound);
  }
}
