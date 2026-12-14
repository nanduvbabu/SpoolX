import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import {
  APP_LINKS,
  MESSAGES,
  SEARCH_DEBOUNCE_MS,
  SURFACE_STATUS_CONFIG,
  SURFACE_SYSTEM_LABELS,
} from '@core/constants';
import { Permission, SurfaceStatus, SurfaceSystem } from '@core/enums';
import { SurfaceRow } from '@core/models';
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
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { SurfaceDialog, SurfaceDialogData } from '../components/surface-dialog/surface-dialog';
import { SurfaceStore } from '../surface.store';

@Component({
  selector: 'app-surface-list',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PageHeader,
    DataGrid,
    EmptyState,
    ErrorState,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle" />
      @if (store.listError(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="store.load()" /></div>
      } @else {
        <app-data-grid
          stateKey="surface"
          csvFileName="surface-treatment"
          rowIdField="id"
          [columnDefs]="columns"
          [rows]="store.items()"
          [total]="store.total()"
          [loading]="store.listLoading()"
          [pageIndex]="store.listQuery().page"
          [pageSize]="store.listQuery().pageSize"
          (rowClicked)="open($event)"
          (pageChanged)="store.setPage($event.pageIndex, $event.pageSize)"
          (sortChanged)="store.setSort($event)"
        >
          <div gridToolbar class="grid-filters" [formGroup]="filters">
            <mat-form-field class="grow" subscriptSizing="dynamic">
              <mat-icon matPrefix>search</mat-icon>
              <mat-label>{{ text.searchPlaceholder }}</mat-label>
              <input matInput type="search" formControlName="search" autocomplete="off" />
            </mat-form-field>
            <mat-form-field subscriptSizing="dynamic">
              <mat-label>Status</mat-label>
              <mat-select formControlName="status">
                <mat-option value="">{{ text.allStatuses }}</mat-option>
                @for (s of statuses; track s) {
                  <mat-option [value]="s">{{ statusConfig[s].label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field subscriptSizing="dynamic">
              <mat-label>System</mat-label>
              <mat-select formControlName="system">
                <mat-option value="">{{ text.allSystems }}</mat-option>
                @for (s of systems; track s) {
                  <mat-option [value]="s">{{ systemLabels[s] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
          <app-empty-state
            gridEmpty
            icon="format_paint"
            [title]="text.emptyTitle"
            [message]="text.emptyMessage"
          />
        </app-data-grid>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurfaceList {
  protected readonly store = inject(SurfaceStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.surface;
  protected readonly statuses = Object.values(SurfaceStatus);
  protected readonly statusConfig = SURFACE_STATUS_CONFIG;
  protected readonly systems = Object.values(SurfaceSystem);
  protected readonly systemLabels = SURFACE_SYSTEM_LABELS;
  protected readonly canUpdate = computed(() => this.permissions.can(Permission.SurfaceUpdate));
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    status: this.fb.control<SurfaceStatus | ''>(this.store.listQuery().filters?.status ?? ''),
    system: this.fb.control<SurfaceSystem | ''>(this.store.listQuery().filters?.system ?? ''),
  });
  protected readonly columns: ColDef<SurfaceRow>[] = [
    keyColumn<SurfaceRow>('spoolNo', 'Spool no.'),
    labelColumn<SurfaceRow>('system', 'System', SURFACE_SYSTEM_LABELS, { width: 280 }),
    statusColumn<SurfaceRow>('status', 'Status', SURFACE_STATUS_CONFIG, { width: 150 }),
    numberColumn<SurfaceRow>('areaM2', 'Area', {
      suffix: ' m²',
      decimals: 1,
      width: 110,
      sortable: false,
    }),
    numberColumn<SurfaceRow>('specifiedDftMicrons', 'Spec DFT', { suffix: ' µm', width: 120 }),
    numberColumn<SurfaceRow>('dftMicrons', 'Measured DFT', {
      suffix: ' µm',
      width: 140,
      cellClassRules: {
        'cell-warn': (p) =>
          p.data !== undefined &&
          p.value !== undefined &&
          Number(p.value) < p.data.specifiedDftMicrons,
      },
    }),
    textColumn<SurfaceRow>('inspector', 'Inspector', { width: 210 }),
    dateColumn<SurfaceRow>('startedAt', 'Started'),
    dateColumn<SurfaceRow>('completedAt', 'Completed'),
  ];

  constructor() {
    this.store.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.store.setFilters({ status: status || undefined }));
    this.filters.controls.system.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((system) => this.store.setFilters({ system: system || undefined }));
  }

  protected open(row: SurfaceRow): void {
    if (this.canUpdate() && this.store.updateRule(row).allowed) {
      this.dialog.open<SurfaceDialog, SurfaceDialogData>(SurfaceDialog, {
        data: { row, store: this.store },
        width: '480px',
      });
    } else {
      this.router.navigate(APP_LINKS.spoolDetail(row.spoolId));
    }
  }
}
