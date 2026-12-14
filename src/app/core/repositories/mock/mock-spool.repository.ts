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
import { assertRule, audit, fail, MOCK_ACTOR, MockDb } from './mock-db';
import { generateId } from '../../utils/id.utils';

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
      return this.insert(dto, MESSAGES.spools.historyCreated);
    });
  }

  listSpoolNumbers(): Observable<readonly string[]> {
    return withLatency(() => this.db.spools.map((s) => s.spoolNo));
  }

  importMany(dtos: readonly CreateSpoolDto[]): Observable<number> {
    return withLatency(() => {
      const seen = new Set<string>();
      for (const dto of dtos) {
        const key = dto.spoolNo.toLowerCase();
        if (seen.has(key)) {
          fail('CONFLICT', MESSAGES.spools.duplicateSpoolNo);
        }
        seen.add(key);
        this.assertUniqueSpoolNo(dto.spoolNo);
      }
      dtos.forEach((dto) => this.insert(dto, MESSAGES.spools.historyImported));
      return dtos.length;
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

  private insert(dto: CreateSpoolDto, note: string): Spool {
    const spool: Spool = { ...dto, ...audit(), status: SpoolStatus.NotStarted, jointsWelded: 0 };
    this.db.spools = [spool, ...this.db.spools];
    this.db.addPlannedJoints(spool);
    this.db.history.push({
      id: generateId(),
      spoolId: spool.id,
      status: spool.status,
      at: spool.createdAt,
      by: MOCK_ACTOR,
      note,
    });
    return spool;
  }

  private assertUniqueSpoolNo(spoolNo: string): void {
    if (this.db.spools.some((s) => s.spoolNo.toLowerCase() === spoolNo.toLowerCase())) {
      fail('CONFLICT', MESSAGES.spools.duplicateSpoolNo);
    }
  }
}
