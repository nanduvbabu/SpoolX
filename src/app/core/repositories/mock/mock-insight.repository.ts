import { inject, Injectable } from '@angular/core';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { Observable } from 'rxjs';
import { NDT_METHOD_LABELS } from '../../constants/material.constants';
import { SPOOL_STAGE_FLOW } from '../../constants/status.constants';
import { NcrStatus, NdtMethod, NdtResult } from '../../enums/quality.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { WelderStatus } from '../../enums/welding.enums';
import { DashboardSummary, StageCount } from '../../models/dashboard.model';
import { NdtSummaryRow, ProjectStatusRow, WelderPerformanceRow } from '../../models/report.model';
import { rejectRatePercent } from '../../utils/rules/quality.rules';
import { spoolWeldProgress } from '../../utils/rules/spool.rules';
import { welderStatus } from '../../utils/rules/welding.rules';
import { InsightRepository } from '../insight.repository';
import { withLatency } from './mock-latency';
import { MockDb } from './mock-db';

const FABRICATION = [SpoolStatus.MaterialIssued, SpoolStatus.FitUp, SpoolStatus.Welding];
const QUALITY = [
  SpoolStatus.Visual,
  SpoolStatus.Ndt,
  SpoolStatus.Repair,
  SpoolStatus.SurfaceTreatment,
  SpoolStatus.FinalQc,
];

@Injectable()
export class MockInsightRepository extends InsightRepository {
  private readonly db = inject(MockDb);

  dashboard(): Observable<DashboardSummary> {
    return withLatency(() => {
      const today = new Date();
      const spools = this.db.spools;
      const lastMove = new Map<string, string>();
      for (const entry of this.db.history) {
        const prev = lastMove.get(entry.spoolId);
        if (!prev || entry.at > prev) {
          lastMove.set(entry.spoolId, entry.at);
        }
      }
      const statuses = [
        ...SPOOL_STAGE_FLOW.filter((s) => s !== SpoolStatus.Dispatched),
        SpoolStatus.Repair,
        SpoolStatus.OnHold,
      ];
      const stages: StageCount[] = statuses.map((status) => {
        const inStage = spools.filter((s) => s.status === status);
        const days = inStage.map((s) =>
          differenceInCalendarDays(today, parseISO(lastMove.get(s.id) ?? s.updatedAt)),
        );
        return {
          status,
          count: inStage.length,
          avgDaysInStage: days.length
            ? Math.round((days.reduce((a, b) => a + b, 0) / days.length) * 10) / 10
            : 0,
        };
      });
      const dispatched = spools.filter((s) => s.status === SpoolStatus.Dispatched);
      const spoolNo = new Map(spools.map((s) => [s.id, s.spoolNo]));
      return {
        totalSpools: spools.length,
        inProduction: spools.filter(
          (s) =>
            s.status !== SpoolStatus.Dispatched &&
            s.status !== SpoolStatus.OnHold &&
            s.status !== SpoolStatus.NotStarted,
        ).length,
        onHold: spools.filter((s) => s.status === SpoolStatus.OnHold).length,
        dispatched: dispatched.length,
        totalWeightKg: spools.reduce((sum, s) => sum + s.weightKg, 0),
        dispatchedWeightKg: dispatched.reduce((sum, s) => sum + s.weightKg, 0),
        weldRejectRatePercent: rejectRatePercent(this.db.ndt),
        openNcrs: this.db.ncrs.filter((n) => n.status === NcrStatus.Open).length,
        overdueSpools: spools.filter(
          (s) => s.status !== SpoolStatus.Dispatched && parseISO(s.requiredDate) < today,
        ).length,
        stages,
        expiringWelders: this.db.welders
          .filter((w) => w.active && welderStatus(w, today) !== WelderStatus.Valid)
          .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn)),
        recentActivity: [...this.db.history]
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 8)
          .map((h) => ({ ...h, spoolNo: spoolNo.get(h.spoolId) ?? '' })),
      };
    });
  }

  projectStatus(): Observable<readonly ProjectStatusRow[]> {
    return withLatency(() =>
      this.db.projects.map((project) => {
        const spools = this.db.spools.filter((s) => s.projectId === project.id);
        const count = (statuses: SpoolStatus[]) =>
          spools.filter((s) => statuses.includes(s.status)).length;
        const joints = spools.reduce((sum, s) => sum + s.jointCount, 0);
        const welded = spools.reduce((sum, s) => sum + s.jointsWelded, 0);
        return {
          projectId: project.id,
          code: project.code,
          name: project.name,
          client: project.client,
          total: spools.length,
          notStarted: count([SpoolStatus.NotStarted]),
          inFabrication: count(FABRICATION),
          inQuality: count(QUALITY),
          packed: count([SpoolStatus.Packed]),
          dispatched: count([SpoolStatus.Dispatched]),
          onHold: count([SpoolStatus.OnHold]),
          weightKg: spools.reduce((sum, s) => sum + s.weightKg, 0),
          progressPercent: spoolWeldProgress({ jointCount: joints, jointsWelded: welded }),
        };
      }),
    );
  }

  welderPerformance(): Observable<readonly WelderPerformanceRow[]> {
    return withLatency(() =>
      this.db.welders.map((welder) => {
        const joints = this.db.joints.filter((j) => j.welderCode === welder.code);
        const ids = new Set(joints.map((j) => j.id));
        const records = this.db.ndt.filter(
          (n) => ids.has(n.jointId) && n.result !== NdtResult.Pending,
        );
        const rejected = records.filter((n) => n.result === NdtResult.Rejected).length;
        return {
          welderCode: welder.code,
          fullName: welder.fullName,
          welds: joints.length,
          tested: records.length,
          rejected,
          repairRatePercent: rejectRatePercent(records),
        };
      }),
    );
  }

  ndtSummary(): Observable<readonly NdtSummaryRow[]> {
    return withLatency(() =>
      Object.values(NdtMethod).map((method) => {
        const records = this.db.ndt.filter((n) => n.method === method);
        return {
          method: NDT_METHOD_LABELS[method],
          total: records.length,
          accepted: records.filter((n) => n.result === NdtResult.Accepted).length,
          rejected: records.filter((n) => n.result === NdtResult.Rejected).length,
          pending: records.filter((n) => n.result === NdtResult.Pending).length,
          rejectRatePercent: rejectRatePercent(records),
        };
      }),
    );
  }
}
