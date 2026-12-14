import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SPOOL_STAGE_FLOW, SPOOL_STATUS_CONFIG } from '@core/constants';
import { AppError, DashboardSummary, ProjectStatusRow } from '@core/models';
import { InsightRepository } from '@core/repositories/insight.repository';
import { toAppError } from '@core/utils/error.utils';
import { BarDatum } from '@shared/components/bar-chart/bar-chart';
import { finalize, forkJoin } from 'rxjs';

/** Stages where waiting longer than this many days counts as a bottleneck. */
const BOTTLENECK_WARNING_DAYS = 7;
const BOTTLENECK_DANGER_DAYS = 14;

@Injectable()
export class DashboardStore {
  private readonly repository = inject(InsightRepository);
  private readonly destroyRef = inject(DestroyRef);

  private readonly summaryState = signal<DashboardSummary | null>(null);
  private readonly projectsState = signal<readonly ProjectStatusRow[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);

  readonly summary = this.summaryState.asReadonly();
  readonly projects = this.projectsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  /** Spool count per stage, in production order, coloured like the status chips. */
  readonly stageChart = computed<readonly BarDatum[]>(() => {
    const stages = this.summaryState()?.stages ?? [];
    return SPOOL_STAGE_FLOW.map((status) => ({
      label: SPOOL_STATUS_CONFIG[status].label,
      value: stages.find((s) => s.status === status)?.count ?? 0,
      tone: SPOOL_STATUS_CONFIG[status].colorToken,
    }));
  });

  /** Average days waiting per active stage, longest first. */
  readonly bottleneckChart = computed<readonly BarDatum[]>(() =>
    (this.summaryState()?.stages ?? [])
      .filter((s) => s.count > 0 && s.avgDaysInStage > 0)
      .sort((a, b) => b.avgDaysInStage - a.avgDaysInStage)
      .map((s) => ({
        label: SPOOL_STATUS_CONFIG[s.status].label,
        value: Math.round(s.avgDaysInStage * 10) / 10,
        tone:
          s.avgDaysInStage >= BOTTLENECK_DANGER_DAYS
            ? 'danger'
            : s.avgDaysInStage >= BOTTLENECK_WARNING_DAYS
              ? 'warning'
              : 'info',
      })),
  );

  load(): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    forkJoin({ summary: this.repository.dashboard(), projects: this.repository.projectStatus() })
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ summary, projects }) => {
          this.summaryState.set(summary);
          this.projectsState.set(projects);
        },
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }
}
