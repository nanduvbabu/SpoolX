import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  HEAT_STATUS_CONFIG,
  IMPORT_TEMPLATE_FILES,
  MATERIAL_IMPORT_FIELDS,
  MaterialImportKey,
  MESSAGES,
} from '@core/constants';
import { HeatStatus } from '@core/enums';
import {
  AppError,
  HeatFilter,
  HeatNumber,
  IssueMaterialDto,
  ListQuery,
  MaterialIssueRow,
  Page,
  Project,
  ReceiveMaterialDto,
  Spool,
} from '@core/models';
import { MaterialRepository } from '@core/repositories/material.repository';
import { ProjectRepository } from '@core/repositories/project.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { canIssueHeat, remainingQuantity } from '@core/utils/rules/material.rules';
import { validateMaterialImport } from '@core/utils/import/material-import';
import { projectChoices } from '@core/utils/import/project-lookup';
import { ImportDialogData } from '@shared/components/import-dialog/import-dialog';
import { finalize, forkJoin, map, Observable, tap } from 'rxjs';

export interface HeatRow extends HeatNumber {
  readonly projectCode: string;
  readonly remaining: number;
  readonly hasMtc: string;
}

@Injectable()
export class MaterialsStore extends ListStore<HeatRow, HeatFilter> {
  private readonly repository = inject(MaterialRepository);
  private readonly projectRepository = inject(ProjectRepository);
  private readonly notifications = inject(NotificationService);

  private readonly projectsState = signal<readonly Project[]>([]);
  private readonly selectedState = signal<HeatNumber | null>(null);
  private readonly issuesState = signal<readonly MaterialIssueRow[]>([]);
  private readonly detailLoadingState = signal(false);
  private readonly detailErrorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);

  readonly projects = this.projectsState.asReadonly();
  readonly selected = this.selectedState.asReadonly();
  readonly issues = this.issuesState.asReadonly();
  readonly detailLoading = this.detailLoadingState.asReadonly();
  readonly detailError = this.detailErrorState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly selectedProject = computed(() =>
    this.projectsState().find((p) => p.id === this.selectedState()?.projectId),
  );
  readonly selectedIssueRule = computed(() => {
    const heat = this.selectedState();
    return heat ? canIssueHeat(heat) : { allowed: false };
  });

  constructor() {
    super({ field: 'receivedAt', direction: 'desc' });
  }

  protected fetch(query: ListQuery<HeatFilter>): Observable<Page<HeatRow>> {
    return forkJoin({
      page: this.repository.list(query),
      projects: this.projectRepository.listAll(),
    }).pipe(
      map(({ page, projects }) => {
        this.projectsState.set(projects);
        const codes = new Map(projects.map((p) => [p.id, p.code]));
        return {
          total: page.total,
          items: page.items.map((h) => ({
            ...h,
            projectCode: codes.get(h.projectId) ?? '',
            remaining: remainingQuantity(h),
            hasMtc: h.mtcNo ? 'Yes' : 'Missing',
          })),
        };
      }),
    );
  }

  loadProjects(): void {
    if (!this.projectsState().length) {
      this.projectRepository
        .listAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((p) => this.projectsState.set(p));
    }
  }

  loadHeat(id: string): void {
    this.loadProjects();
    this.detailLoadingState.set(true);
    this.detailErrorState.set(null);
    forkJoin({ heat: this.repository.getById(id), issues: this.repository.listIssues(id) })
      .pipe(
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ heat, issues }) => {
          this.selectedState.set(heat);
          this.issuesState.set(issues);
        },
        error: (e: unknown) => this.detailErrorState.set(toAppError(e)),
      });
  }

  eligibleSpools(heatId: string): Observable<readonly Spool[]> {
    return this.repository.eligibleSpools(heatId);
  }

  receive(dto: ReceiveMaterialDto): Observable<HeatNumber> {
    return this.mutate(this.repository.receive(dto), (h) =>
      this.notifications.success(MESSAGES.materials.received(h.heatNo)),
    );
  }

  /** Everything the import dialog needs, with the heat numbers already registered. */
  materialImport(): Observable<ImportDialogData<MaterialImportKey, ReceiveMaterialDto>> {
    const text = MESSAGES.import;
    return forkJoin({
      projects: this.projectRepository.listAll(),
      existingHeats: this.repository.listHeatKeys(),
    }).pipe(
      map((context) => ({
        title: text.materialsTitle,
        noun: text.materialsNoun,
        fields: MATERIAL_IMPORT_FIELDS,
        templateFileName: IMPORT_TEMPLATE_FILES.materials,
        projects: projectChoices(context.projects),
        validate: (input) => validateMaterialImport(input, context),
        submit: (dtos) =>
          this.repository.receiveMany(dtos).pipe(
            tap((count) => {
              this.notifications.success(text.imported(count, text.materialsNoun));
              this.load();
            }),
          ),
      })),
    );
  }

  setStatus(heat: HeatNumber, status: HeatStatus): void {
    this.mutate(this.repository.setStatus(heat.id, status), (h) => {
      this.selectedState.set(h);
      this.notifications.success(
        MESSAGES.materials.statusChanged(h.heatNo, HEAT_STATUS_CONFIG[status].label),
      );
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  issue(heat: HeatNumber, dto: IssueMaterialDto, spoolNo: string): Observable<HeatNumber> {
    return this.mutate(this.repository.issue(heat.id, dto), (h) => {
      this.selectedState.set(h);
      this.notifications.success(MESSAGES.materials.issued(h.heatNo, spoolNo));
      this.repository
        .listIssues(h.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((i) => this.issuesState.set(i));
    });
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
