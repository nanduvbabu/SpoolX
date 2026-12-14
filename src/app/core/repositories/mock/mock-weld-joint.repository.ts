import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { NdtMethod, NdtResult } from '../../enums/quality.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { WeldJointStatus, WeldType } from '../../enums/weld-joint-status.enum';
import { Page } from '../../models/common.model';
import { WeldJoint } from '../../models/weld-joint.model';
import { LogWeldDto, WeldLogEntry, WeldLogQuery } from '../../models/welding.model';
import { applyListQuery } from '../../utils/list-query.utils';
import { canLogWeld } from '../../utils/rules/welding.rules';
import { WeldJointRepository } from '../weld-joint.repository';
import { withLatency } from './mock-latency';
import { assertRule, audit, fail, MockDb, now } from './mock-db';

@Injectable()
export class MockWeldJointRepository extends WeldJointRepository {
  private readonly db = inject(MockDb);

  listBySpool(spoolId: string): Observable<readonly WeldJoint[]> {
    return withLatency(() =>
      this.db.joints
        .filter((j) => j.spoolId === spoolId)
        .sort((a, b) => a.jointNo.localeCompare(b.jointNo, undefined, { numeric: true })),
    );
  }

  list(query: WeldLogQuery): Observable<Page<WeldLogEntry>> {
    return withLatency(() =>
      applyListQuery(this.entries(), query, ['spoolNo', 'jointNo', 'welderCode', 'wpsNo']),
    );
  }

  listByWelder(welderCode: string): Observable<readonly WeldLogEntry[]> {
    return withLatency(() =>
      this.entries()
        .filter((e) => e.welderCode === welderCode)
        .sort((a, b) => (b.weldedAt ?? '').localeCompare(a.weldedAt ?? '')),
    );
  }

  logWeld(jointId: string, dto: LogWeldDto): Observable<WeldLogEntry> {
    return withLatency(() => {
      const joint =
        this.db.joints.find((j) => j.id === jointId) ??
        fail('NOT_FOUND', MESSAGES.common.genericError);
      const spool = this.db.spool(joint.spoolId);
      const welder =
        this.db.welders.find((w) => w.code === dto.welderCode) ??
        fail('VALIDATION', MESSAGES.rules.welderNotQualified);
      const wps =
        this.db.wps.find((w) => w.wpsNo === dto.wpsNo) ??
        fail('VALIDATION', MESSAGES.rules.wpsNotCovering);
      assertRule(
        canLogWeld({
          joint,
          welder,
          wps,
          material: spool.material,
          weldDate: new Date(dto.weldedAt),
        }),
      );

      const isRepair = joint.status === WeldJointStatus.Rejected;
      const updated: WeldJoint = {
        ...joint,
        welderCode: dto.welderCode,
        wpsNo: dto.wpsNo,
        weldedAt: dto.weldedAt,
        status: WeldJointStatus.Welded,
        updatedAt: now(),
      };
      this.db.joints = this.db.joints.map((j) => (j.id === jointId ? updated : j));

      if (isRepair) {
        // A repaired joint goes back for NDT retest.
        this.db.ndt.push({
          ...audit(),
          reportNo: `NDT-RT-${3000 + this.db.ndt.length}`,
          spoolId: spool.id,
          jointId,
          jointNo: joint.jointNo,
          method: joint.weldType === WeldType.Butt ? NdtMethod.Rt : NdtMethod.Pt,
          result: NdtResult.Pending,
          inspector: '',
          requestedAt: now(),
        });
      } else {
        const welded = Math.min(spool.jointCount, spool.jointsWelded + 1);
        this.db.updateSpool(spool.id, { jointsWelded: welded });
        if (spool.status === SpoolStatus.FitUp) {
          this.db.moveSpool(spool.id, SpoolStatus.Welding, `First weld ${joint.jointNo} logged.`);
        }
      }
      return this.toEntry(updated);
    });
  }

  private entries(): WeldLogEntry[] {
    return this.db.joints.map((j) => this.toEntry(j));
  }

  private toEntry(joint: WeldJoint): WeldLogEntry {
    const spool = this.db.spools.find((s) => s.id === joint.spoolId);
    return {
      ...joint,
      spoolNo: spool?.spoolNo ?? '',
      projectId: spool?.projectId ?? '',
      material: spool?.material ?? fail('NOT_FOUND', MESSAGES.spools.notFound),
    };
  }
}
