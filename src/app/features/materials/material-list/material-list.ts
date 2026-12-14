import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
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
import { ColDef } from 'ag-grid-community';
import {
  APP_LINKS,
  HEAT_STATUS_CONFIG,
  MATERIAL_FORM_LABELS,
  MATERIAL_GRADE_LABELS,
  MATERIAL_UNIT_LABELS,
  MESSAGES,
  SEARCH_DEBOUNCE_MS,
} from '@core/constants';
import { HeatStatus, Permission } from '@core/enums';
import { PermissionService } from '@core/services/permission.service';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  numberColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { IMPORT_DIALOG_CONFIG, ImportDialog } from '@shared/components/import-dialog/import-dialog';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { HeatRow, MaterialsStore } from '../materials.store';

@Component({
  selector: 'app-material-list',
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
  templateUrl: './material-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaterialList {
  protected readonly store = inject(MaterialsStore);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = MESSAGES.materials;
  protected readonly links = APP_LINKS;
  protected readonly statuses = Object.values(HeatStatus);
  protected readonly statusConfig = HEAT_STATUS_CONFIG;
  protected readonly canReceive = computed(() => this.permissions.can(Permission.MaterialReceive));
  protected readonly importText = MESSAGES.import;
  protected readonly openingImport = signal(false);
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    status: this.fb.control<HeatStatus | ''>(this.store.listQuery().filters?.status ?? ''),
    projectId: this.fb.control(this.store.listQuery().filters?.projectId ?? ''),
  });

  protected readonly columns: ColDef<HeatRow>[] = [
    keyColumn<HeatRow>('heatNo', 'Heat no.'),
    textColumn<HeatRow>('projectCode', 'Project', { width: 100, sortable: false }),
    labelColumn<HeatRow>('grade', 'Grade', MATERIAL_GRADE_LABELS, { width: 190 }),
    labelColumn<HeatRow>('form', 'Item', MATERIAL_FORM_LABELS, { width: 140 }),
    numberColumn<HeatRow>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    statusColumn<HeatRow>('status', 'Status', HEAT_STATUS_CONFIG, { width: 190 }),
    numberColumn<HeatRow>('quantity', 'Received', { width: 110 }),
    numberColumn<HeatRow>('remaining', 'Balance', { width: 110, sortable: false }),
    labelColumn<HeatRow>('unit', 'Unit', MATERIAL_UNIT_LABELS, { width: 80, sortable: false }),
    textColumn<HeatRow>('hasMtc', 'MTC', {
      width: 100,
      sortable: false,
      cellClassRules: { 'cell-warn': (p) => p.value === 'Missing' },
    }),
    textColumn<HeatRow>('supplier', 'Supplier', { width: 200 }),
    dateColumn<HeatRow>('receivedAt', 'Received on'),
  ];

  constructor() {
    this.store.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.store.setFilters({ status: status || undefined }));
    this.filters.controls.projectId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((projectId) => this.store.setFilters({ projectId: projectId || undefined }));
  }

  protected open(row: HeatRow): void {
    this.router.navigate(APP_LINKS.materialDetail(row.id));
  }

  protected clear(): void {
    this.filters.setValue({ search: '', status: '', projectId: '' });
  }

  protected openImport(): void {
    this.openingImport.set(true);
    this.store
      .materialImport()
      .pipe(
        finalize(() => this.openingImport.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => this.dialog.open(ImportDialog, { ...IMPORT_DIALOG_CONFIG, data }));
  }
}
