import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GRID_DEFAULT_PAGE_SIZE, MESSAGES } from '@core/constants';
import {
  AppError,
  CreateProjectDto,
  ListQuery,
  Page,
  Project,
  ProjectFilter,
  ProjectSummary,
  Spool,
  SpoolQuery,
  UpdateProjectDto,
} from '@core/models';
import { ProjectRepository } from '@core/repositories/project.repository';
import { SpoolRepository } from '@core/repositories/spool.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { finalize, forkJoin, map, Observable, tap } from 'rxjs';

export interface ProjectRow extends Project {
  readonly totalSpools: number;
  readonly dispatchedSpools: number;
  readonly onHoldSpools: number;
  readonly totalWeightKg: number;
  readonly progressPercent: number;
}

const EMPTY_SUMMARY: Omit<ProjectSummary, 'projectId'> = {
  totalSpools: 0,
  dispatchedSpools: 0,
  onHoldSpools: 0,
  totalWeightKg: 0,
  progressPercent: 0,
};

@Injectable()
export class ProjectsStore extends ListStore<ProjectRow, ProjectFilter> {
  private readonly repository = inject(ProjectRepository);
  private readonly spoolRepository = inject(SpoolRepository);
  private readonly notifications = inject(NotificationService);

  private readonly selectedState = signal<ProjectRow | null>(null);
  private readonly detailLoadingState = signal(false);
  private readonly detailErrorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);
  private readonly spoolPageState = signal<Page<Spool>>({ items: [], total: 0 });
  private readonly spoolQueryState = signal<SpoolQuery>({
    page: 0,
    pageSize: GRID_DEFAULT_PAGE_SIZE,
    sort: { field: 'spoolNo', direction: 'asc' },
  });
  private readonly spoolsLoadingState = signal(false);

  readonly selected = this.selectedState.asReadonly();
  readonly detailLoading = this.detailLoadingState.asReadonly();
  readonly detailError = this.detailErrorState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly spoolQuery = this.spoolQueryState.asReadonly();
  readonly spools = computed(() => this.spoolPageState().items);
  readonly spoolTotal = computed(() => this.spoolPageState().total);
  readonly spoolsLoading = this.spoolsLoadingState.asReadonly();

  constructor() {
    super({ field: 'code', direction: 'asc' });
  }

  protected fetch(query: ListQuery<ProjectFilter>): Observable<Page<ProjectRow>> {
    return forkJoin({
      page: this.repository.list(query),
      summaries: this.repository.summaries(),
    }).pipe(
      map(({ page, summaries }) => ({
        total: page.total,
        items: page.items.map((p) => this.toRow(p, summaries)),
      })),
    );
  }

  loadProject(id: string): void {
    this.detailLoadingState.set(true);
    this.detailErrorState.set(null);
    if (this.selectedState()?.id !== id) {
      this.selectedState.set(null);
    }
    forkJoin({ project: this.repository.getById(id), summaries: this.repository.summaries() })
      .pipe(
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ project, summaries }) => {
          this.selectedState.set(this.toRow(project, summaries));
          this.spoolQueryState.update((q) => ({ ...q, page: 0, filters: { projectId: id } }));
          this.loadSpools();
        },
        error: (error: unknown) => this.detailErrorState.set(toAppError(error)),
      });
  }

  setSpoolPage(page: number, pageSize: number): void {
    this.spoolQueryState.update((q) => ({ ...q, page, pageSize }));
    this.loadSpools();
  }

  setSpoolSort(sort: SpoolQuery['sort']): void {
    this.spoolQueryState.update((q) => ({ ...q, sort, page: 0 }));
    this.loadSpools();
  }

  create(dto: CreateProjectDto): Observable<Project> {
    return this.mutate(this.repository.create(dto), (p) =>
      this.notifications.success(MESSAGES.projects.created(p.code)),
    );
  }

  update(id: string, dto: UpdateProjectDto): Observable<Project> {
    return this.mutate(this.repository.update(id, dto), (p) =>
      this.notifications.success(MESSAGES.projects.updated(p.code)),
    );
  }

  private loadSpools(): void {
    this.spoolsLoadingState.set(true);
    this.spoolRepository
      .list(this.spoolQueryState())
      .pipe(
        finalize(() => this.spoolsLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => this.spoolPageState.set(page));
  }

  private toRow(project: Project, summaries: readonly ProjectSummary[]): ProjectRow {
    const summary = summaries.find((s) => s.projectId === project.id) ?? EMPTY_SUMMARY;
    return { ...project, ...summary, id: project.id };
  }

  private mutate<T>(source: Observable<T>, onSuccess: (value: T) => void): Observable<T> {
    this.savingState.set(true);
    return source.pipe(
      tap({
        next: onSuccess,
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
