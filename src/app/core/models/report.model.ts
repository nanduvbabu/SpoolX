export interface ProjectStatusRow {
  readonly projectId: string;
  readonly code: string;
  readonly name: string;
  readonly client: string;
  readonly total: number;
  readonly notStarted: number;
  readonly inFabrication: number;
  readonly inQuality: number;
  readonly packed: number;
  readonly dispatched: number;
  readonly onHold: number;
  readonly weightKg: number;
  readonly progressPercent: number;
}

export interface WelderPerformanceRow {
  readonly welderCode: string;
  readonly fullName: string;
  readonly welds: number;
  readonly tested: number;
  readonly rejected: number;
  readonly repairRatePercent: number;
}

export interface NdtSummaryRow {
  readonly method: string;
  readonly total: number;
  readonly accepted: number;
  readonly rejected: number;
  readonly pending: number;
  readonly rejectRatePercent: number;
}
