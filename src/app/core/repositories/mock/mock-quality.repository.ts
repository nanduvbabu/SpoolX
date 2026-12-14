import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { NcrStatus, NdtResult } from '../../enums/quality.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { WeldJointStatus } from '../../enums/weld-joint-status.enum';
import { Page } from '../../models/common.model';
import {
  CreateNcrDto,
  Ncr,
  NcrQuery,
  NcrRow,
  NdtQuery,
  NdtResultOutcome,
  NdtRow,
  RecordNdtResultDto,
} from '../../models/quality.model';
import { applyListQuery } from '../../utils/list-query.utils';
import { canCloseNcr, canRecordNdt, isRepeatFailure } from '../../utils/rules/quality.rules';
import { QualityRepository } from '../quality.repository';
import { withLatency } from './mock-latency';
import { assertRule, audit, fail, MOCK_ACTOR, MockDb, now } from './mock-db';

@Injectable()
export class MockQualityRepository extends QualityRepository {
  private readonly db = inject(MockDb);

  listNdt(query: NdtQuery): Observable<Page<NdtRow>> {
    return withLatency(() =>
      applyListQuery(
        this.db.ndt.map((n) => ({ ...n, spoolNo: this.db.spoolNo(n.spoolId) })),
        query,
        ['reportNo', 'spoolNo', 'jointNo', 'inspector'],
      ),
    );
  }

  recordNdt(id: string, dto: RecordNdtResultDto): Observable<NdtResultOutcome> {
    return withLatency(() => {
      const current =
        this.db.ndt.find((n) => n.id === id) ?? fail('NOT_FOUND', MESSAGES.common.genericError);
      assertRule(canRecordNdt(current));
      const record = { ...current, ...dto, inspectedAt: now(), updatedAt: now() };
      this.db.ndt = this.db.ndt.map((n) => (n.id === id ? record : n));

      const joint = this.db.joints.find((j) => j.id === current.jointId);
      let repeatFailure = false;
      if (joint) {
        const rejected = dto.result === NdtResult.Rejected;
        repeatFailure = rejected && isRepeatFailure(joint);
        const status = rejected
          ? WeldJointStatus.Rejected
          : joint.repairCount > 0
            ? WeldJointStatus.Repaired
            : WeldJointStatus.Accepted;
        this.db.joints = this.db.joints.map((j) =>
          j.id === joint.id
            ? { ...j, status, repairCount: j.repairCount + (rejected ? 1 : 0), updatedAt: now() }
            : j,
        );
        const spool = this.db.spool(joint.spoolId);
        if (rejected && spool.status !== SpoolStatus.Repair) {
          this.db.moveSpool(
            spool.id,
            SpoolStatus.Repair,
            `${current.reportNo}: ${dto.defect ?? 'rejected'} on ${joint.jointNo}.`,
          );
        }
      }
      return { record, repeatFailure };
    });
  }

  listNcrs(query: NcrQuery): Observable<Page<NcrRow>> {
    return withLatency(() =>
      applyListQuery(
        this.db.ncrs.map((n) => this.toRow(n)),
        query,
        ['ncrNo', 'spoolNo', 'title'],
      ),
    );
  }

  createNcr(dto: CreateNcrDto): Observable<NcrRow> {
    return withLatency(() => {
      this.db.spool(dto.spoolId);
      const max = Math.max(0, ...this.db.ncrs.map((n) => Number(n.ncrNo.split('-').pop()) || 0));
      const ncr: Ncr = {
        ...dto,
        ...audit(),
        ncrNo: `NCR-24-${String(max + 1).padStart(3, '0')}`,
        status: NcrStatus.Open,
        raisedBy: MOCK_ACTOR,
        raisedAt: now(),
      };
      this.db.ncrs = [ncr, ...this.db.ncrs];
      return this.toRow(ncr);
    });
  }

  closeNcr(id: string, correctiveAction: string): Observable<NcrRow> {
    return withLatency(() => {
      const current =
        this.db.ncrs.find((n) => n.id === id) ?? fail('NOT_FOUND', MESSAGES.common.genericError);
      assertRule(canCloseNcr(current));
      const closed: Ncr = {
        ...current,
        status: NcrStatus.Closed,
        correctiveAction,
        closedAt: now(),
        updatedAt: now(),
      };
      this.db.ncrs = this.db.ncrs.map((n) => (n.id === id ? closed : n));
      return this.toRow(closed);
    });
  }

  private toRow(ncr: Ncr): NcrRow {
    return { ...ncr, spoolNo: this.db.spoolNo(ncr.spoolId) };
  }
}
