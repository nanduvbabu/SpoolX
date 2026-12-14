import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { Page } from '../../models/common.model';
import {
  CreateSpoolDto,
  Spool,
  SpoolHistoryEntry,
  SpoolQuery,
  UpdateSpoolDto,
} from '../../models/spool.model';
import { applyListQuery } from '../../utils/list-query.utils';
import {
  canAdvanceSpool,
  canDeleteSpool,
  canEditSpool,
  nextSpoolStatus,
} from '../../utils/rules/spool.rules';
import { SpoolRepository } from '../spool.repository';
import { withLatency } from './mock-latency';
import { assertRule, audit, fail, MockDb } from './mock-db';

const SEARCH_FIELDS: readonly (keyof Spool)[] = ['spoolNo', 'lineNo', 'isoDrawingNo', 'bay'];

@Injectable()
export class MockSpoolRepository extends SpoolRepository {
  private readonly db = inject(MockDb);

  list(query: SpoolQuery): Observable<Page<Spool>> {
    return withLatency(() => applyListQuery(this.db.spools, query, SEARCH_FIELDS));
  }

  getById(id: string): Observable<Spool> {
    return withLatency(() => this.db.spool(id));
  }

  create(dto: CreateSpoolDto): Observable<Spool> {
    return withLatency(() => {
      this.assertUniqueSpoolNo(dto.spoolNo);
      const spool: Spool = { ...dto, ...audit(), status: SpoolStatus.NotStarted, jointsWelded: 0 };
      this.db.spools = [spool, ...this.db.spools];
      this.db.history.push({
        id: spool.id + '-h',
        spoolId: spool.id,
        status: spool.status,
        at: spool.createdAt,
        by: 'You (demo)',
        note: 'Spool created.',
      });
      return spool;
    });
  }

  update(id: string, dto: UpdateSpoolDto): Observable<Spool> {
    return withLatency(() => {
      const current = this.db.spool(id);
      assertRule(canEditSpool(current));
      if (dto.spoolNo && dto.spoolNo !== current.spoolNo) {
        this.assertUniqueSpoolNo(dto.spoolNo);
      }
      return this.db.updateSpool(id, dto);
    });
  }

  delete(id: string): Observable<void> {
    return withLatency(() => {
      assertRule(canDeleteSpool(this.db.spool(id)));
      this.db.spools = this.db.spools.filter((s) => s.id !== id);
      this.db.history = this.db.history.filter((h) => h.spoolId !== id);
    });
  }

  advanceStatus(id: string, note?: string): Observable<Spool> {
    return withLatency(() => {
      const current = this.db.spool(id);
      assertRule(canAdvanceSpool(current, { openNcrs: this.db.openNcrCount(id) }));
      const next =
        nextSpoolStatus(current.status) ??
        fail('RULE_VIOLATION', MESSAGES.rules.spoolAlreadyDispatched);
      return this.db.moveSpool(id, next, note);
    });
  }

  getHistory(id: string): Observable<readonly SpoolHistoryEntry[]> {
    return withLatency(() =>
      this.db.history.filter((h) => h.spoolId === id).sort((a, b) => b.at.localeCompare(a.at)),
    );
  }

  private assertUniqueSpoolNo(spoolNo: string): void {
    if (this.db.spools.some((s) => s.spoolNo.toLowerCase() === spoolNo.toLowerCase())) {
      fail('CONFLICT', MESSAGES.spools.duplicateSpoolNo);
    }
  }
}
