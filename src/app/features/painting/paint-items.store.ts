import { inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IMPORT_TEMPLATE_FILES,
  MESSAGES,
  PAINT_IMPORT_FIELDS,
  PaintImportKey,
} from '@core/constants';
import {
  AppError,
  ListQuery,
  Page,
  PaintItemDetail,
  PaintItemFilter,
  PaintItemRow,
  PaintSystem,
  Project,
  ReceivePaintItemDto,
} from '@core/models';
import { PaintItemRepository } from '@core/repositories/paint-item.repository';
import { PaintSystemRepository } from '@core/repositories/paint-system.repository';
import { ProjectRepository } from '@core/repositories/project.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { validatePaintItemImport } from '@core/utils/import/paint-item-import';
import { projectChoices } from '@core/utils/import/project-lookup';
import { ListStore } from '@core/utils/list-store';
import { ImportDialogData } from '@shared/components/import-dialog/import-dialog';
import { finalize, forkJoin, map, Observable, tap } from 'rxjs';

/** Items register, item detail and receiving deliveries. */
@Injectable()
export class PaintItemsStore extends ListStore<PaintItemRow, PaintItemFilter> {
  private readonly repository = inject(PaintItemRepository);
  private readonly systemRepository = inject(PaintSystemRepository);
  private readonly projectRepository = inject(ProjectRepository);
  private readonly notifications = inject(NotificationService);

  private readonly projectsState = signal<readonly Project[]>([]);
  private readonly systemsState = signal<readonly PaintSystem[]>([]);
  private readonly fabricatorsState = signal<readonly string[]>([]);
  private readonly detailState = signal<PaintItemDetail | null>(null);
  private readonly detailLoadingState = signal(false);
  private readonly detailErrorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);
  private lookupsLoaded = false;

  readonly projects = this.projectsState.asReadonly();
  readonly systems = this.systemsState.asReadonly();
  readonly fabricators = this.fabricatorsState.asReadonly();
  readonly detail = this.detailState.asReadonly();
  readonly detailLoading = this.detailLoadingState.asReadonly();
  readonly detailError = this.detailErrorState.asReadonly();
  readonly saving = this.savingState.asReadonly();

  constructor() {
    super({ field: 'receivedOn', direction: 'desc' });
  }

  protected fetch(query: ListQuery<PaintItemFilter>): Observable<Page<PaintItemRow>> {
    return this.repository.list(query);
  }

  /** Projects, paint systems and known fabricators for filters and forms. */
  loadLookups(): void {
    if (this.lookupsLoaded) {
      return;
    }
    this.lookupsLoaded = true;
    forkJoin({
      projects: this.projectRepository.listAll(),
      systems: this.systemRepository.listAll(),
      fabricators: this.repository.listFabricators(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ projects, systems, fabricators }) => {
          this.projectsState.set(projects);
          this.systemsState.set(systems);
          this.fabricatorsState.set(fabricators);
        },
        error: () => (this.lookupsLoaded = false),
      });
  }

  loadDetail(id: string): void {
    this.detailLoadingState.set(true);
    this.detailErrorState.set(null);
    this.repository
      .getDetail(id)
      .pipe(
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (detail) => this.detailState.set(detail),
        error: (e: unknown) => this.detailErrorState.set(toAppError(e)),
      });
  }

  receive(dtos: readonly ReceivePaintItemDto[]): Observable<number> {
    this.savingState.set(true);
    return this.repository.receiveMany(dtos).pipe(
      tap({
        next: (count) => {
          this.notifications.success(MESSAGES.paint.receivedItems(count));
          this.lookupsLoaded = false;
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }

  /** Everything the import dialog needs, with the mark numbers already registered. */
  paintImport(): Observable<ImportDialogData<PaintImportKey, ReceivePaintItemDto>> {
    const text = MESSAGES.import;
    return forkJoin({
      projects: this.projectRepository.listAll(),
      systems: this.systemRepository.listAll(),
      existingItems: this.repository.listItemKeys(),
    }).pipe(
      map((context) => ({
        title: text.paintTitle,
        noun: text.paintNoun,
        fields: PAINT_IMPORT_FIELDS,
        templateFileName: IMPORT_TEMPLATE_FILES.paintItems,
        projects: projectChoices(context.projects),
        validate: (input) =>
          validatePaintItemImport(input, { ...context, today: new Date().toISOString() }),
        submit: (dtos) =>
          this.repository.receiveMany(dtos).pipe(
            tap((count) => {
              this.notifications.success(text.imported(count, text.paintNoun));
              this.lookupsLoaded = false;
              this.load();
            }),
          ),
      })),
    );
  }
}
