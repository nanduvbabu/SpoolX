import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import {
  APP_LINKS,
  MESSAGES,
  PAINT_ITEM_TYPE_LABELS,
  PAINT_STAGE_CONFIG,
  PAINT_STAGE_FLOW,
  SEARCH_DEBOUNCE_MS,
} from '@core/constants';
import { PaintItemType, PaintStage, Permission } from '@core/enums';
import { PaintItemRow } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { IMPORT_DIALOG_CONFIG, ImportDialog } from '@shared/components/import-dialog/import-dialog';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { PaintItemsStore } from '../paint-items.store';
import { buildPaintItemColumns } from './paint-item-list.columns';

function isStage(value: string | undefined): value is PaintStage {
  return PAINT_STAGE_FLOW.some((s) => s === value);
}

@Component({
  selector: 'app-paint-item-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PageHeader,
    DataGrid,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './paint-item-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintItemList {
  /** Query parameters: search text, stage and project, for links from the overview. */
  readonly q = input<string>();
  readonly stage = input<string>();
  readonly project = input<string>();

  protected readonly store = inject(PaintItemsStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.paint;
  protected readonly importText = MESSAGES.import;
  protected readonly links = APP_LINKS;
  protected readonly columns = buildPaintItemColumns();
  protected readonly stages = PAINT_STAGE_FLOW;
  protected readonly stageConfig = PAINT_STAGE_CONFIG;
  protected readonly types = Object.values(PaintItemType);
  protected readonly typeLabels = PAINT_ITEM_TYPE_LABELS;
  protected readonly canReceive = computed(() => this.permissions.can(Permission.PaintReceive));
  protected readonly canRecord = computed(
    () =>
      this.permissions.can(Permission.PaintRecord) ||
      this.permissions.can(Permission.PaintDispatch),
  );
  protected readonly openingImport = signal(false);

  private readonly query = this.store.listQuery();
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.query.search ?? ''),
    projectId: this.fb.control(this.query.filters?.projectId ?? ''),
    stage: this.fb.control<PaintStage | ''>(this.query.filters?.stage ?? ''),
    type: this.fb.control<PaintItemType | ''>(this.query.filters?.type ?? ''),
    paintSystemId: this.fb.control(this.query.filters?.paintSystemId ?? ''),
  });

  constructor() {
    this.store.loadLookups();

    effect(() => {
      const q = this.q();
      const stage = this.stage();
      const project = this.project();
      untracked(() => {
        if (q === undefined && stage === undefined && project === undefined) {
          this.store.load();
          return;
        }
        // A link from the overview or the toolbar search starts from a clean filter.
        const filters = {
          stage: isStage(stage) ? stage : undefined,
          projectId: project || undefined,
          type: undefined,
          paintSystemId: undefined,
        };
        this.filters.setValue(
          {
            search: q ?? '',
            projectId: filters.projectId ?? '',
            stage: filters.stage ?? '',
            type: '',
            paintSystemId: '',
          },
          { emitEvent: false },
        );
        this.store.setSearchAndFilters(q ?? '', filters);
      });
    });

    const c = this.filters.controls;
    c.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    c.projectId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((v) => this.store.setFilters({ projectId: v || undefined }));
    c.stage.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((v) => this.store.setFilters({ stage: v || undefined }));
    c.type.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((v) => this.store.setFilters({ type: v || undefined }));
    c.paintSystemId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((v) => this.store.setFilters({ paintSystemId: v || undefined }));
  }

  protected open(row: PaintItemRow): void {
    this.router.navigate(APP_LINKS.paintItemDetail(row.id));
  }

  protected clear(): void {
    this.filters.setValue({ search: '', projectId: '', stage: '', type: '', paintSystemId: '' });
  }

  protected openImport(): void {
    this.openingImport.set(true);
    this.store
      .paintImport()
      .pipe(
        finalize(() => this.openingImport.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => this.dialog.open(ImportDialog, { ...IMPORT_DIALOG_CONFIG, data }));
  }
}
