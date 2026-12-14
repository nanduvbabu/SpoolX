import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  GRID_DEFAULT_PAGE_SIZE,
  IMPORT_TEMPLATE_FILES,
  MESSAGES,
  SPOOL_IMPORT_FIELDS,
  SPOOL_STATUS_CONFIG,
  SpoolImportKey,
} from '@core/constants';
import {
  AppError,
  CreateSpoolDto,
  Page,
  Project,
  Spool,
  SpoolFilter,
  SpoolHistoryEntry,
  SpoolQuery,
  UpdateSpoolDto,
  WeldJoint,
} from '@core/models';
import { ProjectRepository } from '@core/repositories/project.repository';
import { SpoolRepository } from '@core/repositories/spool.repository';
import { WeldJointRepository } from '@core/repositories/weld-joint.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import {
  canAdvanceSpool,
  canDeleteSpool,
  canEditSpool,
  nextSpoolStatus,
  spoolWeldProgress,
} from '@core/utils/rules/spool.rules';
import { projectChoices } from '@core/utils/import/project-lookup';
import { validateSpoolImport } from '@core/utils/import/spool-import';
import { ImportDialogData } from '@shared/components/import-dialog/import-dialog';
import { finalize, forkJoin, map, Observable, Subscription, switchMap, tap } from 'rxjs';

export interface SpoolRow extends Spool {
  readonly projectCode: string;
  readonly progress: number;
}

const INITIAL_QUERY: SpoolQuery = {
  page: 0,
  pageSize: GRID_DEFAULT_PAGE_SIZE,
  sort: { field: 'updatedAt', direction: 'desc' },
};

/** Spools feature state. Provided at the spools route, shared by list, detail and form. */
@Injectable()
export class SpoolsStore {
  private readonly spoolRepository = inject(SpoolRepository);
  private readonly projectRepository = inject(ProjectRepository);
  private readonly jointRepository = inject(WeldJointRepository);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  // List state
  private readonly queryState = signal<SpoolQuery>(INITIAL_QUERY);
  private readonly pageState = signal<Page<Spool>>({ items: [], total: 0 });
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);
  private readonly projectsState = signal<readonly Project[]>([]);

  // Detail state
  private readonly selectedState = signal<Spool | null>(null);
  private readonly jointsState = signal<readonly WeldJoint[]>([]);
  private readonly historyState = signal<readonly SpoolHistoryEntry[]>([]);
  private readonly detailLoadingState = signal(false);
  private readonly detailErrorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);

  readonly query = this.queryState.asReadonly();
  readonly total = computed(() => this.pageState().total);
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly projects = this.projectsState.asReadonly();
  readonly selected = this.selectedState.asReadonly();
  readonly joints = this.jointsState.asReadonly();
  readonly history = this.historyState.asReadonly();
  readonly detailLoading = this.detailLoadingState.asReadonly();
  readonly detailError = this.detailErrorState.asReadonly();
  readonly saving = this.savingState.asReadonly();

  readonly projectsById = computed(() => new Map(this.projectsState().map((p) => [p.id, p])));

  readonly rows = computed<readonly SpoolRow[]>(() => {
    const projects = this.projectsById();
    return this.pageState().items.map((spool) => ({
      ...spool,
      projectCode: projects.get(spool.projectId)?.code ?? '',
      progress: spoolWeldProgress(spool),
    }));
  });

  readonly selectedProject = computed(() => {
    const spool = this.selectedState();
    return spool ? this.projectsById().get(spool.projectId) : undefined;
  });

  /** What the user may do with the selected spool, and why not. */
  readonly selectedRules = computed(() => {
    const spool = this.selectedState();
    if (!spool) {
      return null;
    }
    const next = nextSpoolStatus(spool.status);
    return {
      edit: canEditSpool(spool),
      delete: canDeleteSpool(spool),
      advance: canAdvanceSpool(spool),
      next,
      nextLabel: next ? SPOOL_STATUS_CONFIG[next].label : undefined,
      progress: spoolWeldProgress(spool),
    };
  });

  private listSubscription?: Subscription;
  private detailSubscription?: Subscription;

  loadProjects(): void {
    if (this.projectsState().length) {
      return;
    }
    this.projectRepository
      .listAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((projects) => this.projectsState.set(projects));
  }

  load(): void {
    this.listSubscription?.unsubscribe();
    this.loadingState.set(true);
    this.errorState.set(null);
    this.listSubscription = this.spoolRepository
      .list(this.queryState())
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => this.pageState.set(page),
        error: (error: unknown) => this.errorState.set(toAppError(error)),
      });
  }

  setSearch(search: string, options: { load: boolean } = { load: true }): void {
    if ((this.queryState().search ?? '') === search) {
      return;
    }
    this.queryState.update((query) => ({ ...query, search, page: 0 }));
    if (options.load) {
      this.load();
    }
  }

  setFilters(filters: Partial<SpoolFilter>): void {
    this.updateQuery({ filters: { ...this.queryState().filters, ...filters }, page: 0 });
  }

  setPage(page: number, pageSize: number): void {
    this.updateQuery({ page, pageSize });
  }

  setSort(sort: SpoolQuery['sort']): void {
    this.updateQuery({ sort: sort ?? INITIAL_QUERY.sort, page: 0 });
  }

  loadSpool(id: string): void {
    this.detailSubscription?.unsubscribe();
    if (this.selectedState()?.id !== id) {
      this.selectedState.set(null);
      this.jointsState.set([]);
      this.historyState.set([]);
    }
    this.detailLoadingState.set(true);
    this.detailErrorState.set(null);
    this.detailSubscription = forkJoin({
      spool: this.spoolRepository.getById(id),
      joints: this.jointRepository.listBySpool(id),
      history: this.spoolRepository.getHistory(id),
    })
      .pipe(
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ spool, joints, history }) => {
          this.selectedState.set(spool);
          this.jointsState.set(joints);
          this.historyState.set(history);
        },
        error: (error: unknown) => this.detailErrorState.set(toAppError(error)),
      });
  }

  create(dto: CreateSpoolDto): Observable<Spool> {
    return this.mutate(this.spoolRepository.create(dto), (spool) => {
      this.notifications.success(MESSAGES.spools.created(spool.spoolNo));
      this.selectedState.set(spool);
    });
  }

  update(id: string, dto: UpdateSpoolDto): Observable<Spool> {
    return this.mutate(this.spoolRepository.update(id, dto), (spool) => {
      this.notifications.success(MESSAGES.spools.updated(spool.spoolNo));
      this.selectedState.set(spool);
    });
  }

  delete(spool: Spool): Observable<void> {
    return this.mutate(this.spoolRepository.delete(spool.id), () => {
      this.notifications.success(MESSAGES.spools.deleted(spool.spoolNo));
      this.selectedState.set(null);
    });
  }

  advance(spool: Spool): Observable<readonly SpoolHistoryEntry[]> {
    return this.mutate(
      this.spoolRepository.advanceStatus(spool.id).pipe(
        tap((updated) => {
          this.selectedState.set(updated);
          this.notifications.success(
            MESSAGES.spools.advanced(updated.spoolNo, SPOOL_STATUS_CONFIG[updated.status].label),
          );
        }),
        switchMap(() => this.spoolRepository.getHistory(spool.id)),
      ),
      (history) => this.historyState.set(history),
    );
  }

  /**
   * Everything the import dialog needs: the projects and the spool numbers already taken,
   * loaded fresh so duplicates are flagged before anything is saved.
   */
  spoolImport(): Observable<ImportDialogData<SpoolImportKey, CreateSpoolDto>> {
    const text = MESSAGES.import;
    return forkJoin({
      projects: this.projectRepository.listAll(),
      existingSpoolNos: this.spoolRepository.listSpoolNumbers(),
    }).pipe(
      map((context) => ({
        title: text.spoolsTitle,
        noun: text.spoolsNoun,
        fields: SPOOL_IMPORT_FIELDS,
        templateFileName: IMPORT_TEMPLATE_FILES.spools,
        projects: projectChoices(context.projects),
        validate: (input) => validateSpoolImport(input, context),
        submit: (dtos) => this.importSpools(dtos),
      })),
    );
  }

  /** Saves imported spools. Errors are left to the import dialog to show. */
  private importSpools(dtos: readonly CreateSpoolDto[]): Observable<number> {
    return this.spoolRepository.importMany(dtos).pipe(
      tap((count) => {
        this.notifications.success(MESSAGES.import.imported(count, MESSAGES.import.spoolsNoun));
        this.load();
      }),
    );
  }

  private updateQuery(patch: Partial<SpoolQuery>): void {
    this.queryState.update((query) => ({ ...query, ...patch }));
    this.load();
  }

  /** Runs a mutation with the saving flag, and shows rule or server errors as a snackbar. */
  private mutate<T>(source: Observable<T>, onSuccess: (value: T) => void): Observable<T> {
    this.savingState.set(true);
    return source.pipe(
      tap({
        next: onSuccess,
        error: (error: unknown) => this.notifications.error(toAppError(error).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
