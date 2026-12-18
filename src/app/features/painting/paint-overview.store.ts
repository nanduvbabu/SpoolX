import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppError, PaintSummary, Project } from '@core/models';
import { PaintItemRepository } from '@core/repositories/paint-item.repository';
import { ProjectRepository } from '@core/repositories/project.repository';
import { toAppError } from '@core/utils/error.utils';
import { finalize, Subscription } from 'rxjs';

/** Totals for the paint shop overview, for all projects or one. */
@Injectable()
export class PaintOverviewStore {
  private readonly repository = inject(PaintItemRepository);
  private readonly projectRepository = inject(ProjectRepository);
  private readonly destroyRef = inject(DestroyRef);

  private readonly summaryState = signal<PaintSummary | null>(null);
  private readonly projectsState = signal<readonly Project[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);
  private readonly projectIdState = signal('');
  private subscription?: Subscription;

  readonly summary = this.summaryState.asReadonly();
  readonly projects = this.projectsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly projectId = this.projectIdState.asReadonly();

  loadProjects(): void {
    this.projectRepository
      .listAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((projects) => this.projectsState.set(projects));
  }

  setProject(projectId: string): void {
    this.projectIdState.set(projectId);
    this.load();
  }

  load(): void {
    this.subscription?.unsubscribe();
    this.loadingState.set(true);
    this.errorState.set(null);
    this.subscription = this.repository
      .summary(this.projectIdState() || undefined)
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (summary) => this.summaryState.set(summary),
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }
}
