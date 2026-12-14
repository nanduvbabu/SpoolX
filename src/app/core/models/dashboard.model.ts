import { SpoolStatus } from '../enums/spool-status.enum';
import { SpoolHistoryEntry } from './spool.model';
import { Welder } from './welding.model';

export interface StageCount {
  readonly status: SpoolStatus;
  readonly count: number;
  /** Average days spools have spent in this stage so far. */
  readonly avgDaysInStage: number;
}

export interface DashboardSummary {
  readonly totalSpools: number;
  readonly inProduction: number;
  readonly onHold: number;
  readonly dispatched: number;
  readonly totalWeightKg: number;
  readonly dispatchedWeightKg: number;
  readonly weldRejectRatePercent: number;
  readonly openNcrs: number;
  readonly overdueSpools: number;
  readonly stages: readonly StageCount[];
  readonly expiringWelders: readonly Welder[];
  readonly recentActivity: readonly (SpoolHistoryEntry & { readonly spoolNo: string })[];
}
