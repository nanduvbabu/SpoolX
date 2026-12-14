import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppError, NdtSummaryRow, ProjectStatusRow, WelderPerformanceRow } from '@core/models';
import { InsightRepository } from '@core/repositories/insight.repository';
import { toAppError } from '@core/utils/error.utils';
import { finalize, forkJoin } from 'rxjs';

@Injectable()
export class ReportsStore {
  private readonly repository = inject(InsightRepository);
  private readonly destroyRef = inject(DestroyRef);

  private readonly projectsState = signal<readonly ProjectStatusRow[]>([]);
  private readonly weldersState = signal<readonly WelderPerformanceRow[]>([]);
  private readonly ndtState = signal<readonly NdtSummaryRow[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);

  readonly projects = this.projectsState.asReadonly();
  readonly welders = this.weldersState.asReadonly();
  readonly ndt = this.ndtState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  load(): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    forkJoin({
      projects: this.repository.projectStatus(),
      welders: this.repository.welderPerformance(),
      ndt: this.repository.ndtSummary(),
    })
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ projects, welders, ndt }) => {
          this.projectsState.set(projects);
          this.weldersState.set(welders);
          this.ndtState.set(ndt);
        },
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }
}
