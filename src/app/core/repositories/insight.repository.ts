import { Observable } from 'rxjs';
import { DashboardSummary } from '../models/dashboard.model';
import { NdtSummaryRow, ProjectStatusRow, WelderPerformanceRow } from '../models/report.model';

/** Read-only aggregates. In phase 2 these become database views or RPCs. */
export abstract class InsightRepository {
  abstract dashboard(): Observable<DashboardSummary>;
  abstract projectStatus(): Observable<readonly ProjectStatusRow[]>;
  abstract welderPerformance(): Observable<readonly WelderPerformanceRow[]>;
  abstract ndtSummary(): Observable<readonly NdtSummaryRow[]>;
}
