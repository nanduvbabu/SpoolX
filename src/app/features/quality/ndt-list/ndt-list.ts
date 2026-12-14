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
  NDT_METHOD_LABELS,
  NDT_RESULT_CONFIG,
  SEARCH_DEBOUNCE_MS,
} from '@core/constants';
import { NdtMethod, NdtResult, Permission } from '@core/enums';
import { NdtRow } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import {
  NdtResultDialog,
  NdtResultDialogData,
} from '../components/ndt-result-dialog/ndt-result-dialog';
import { QualityTabs } from '../components/quality-tabs/quality-tabs';
import { NdtStore } from '../quality.stores';

@Component({
  selector: 'app-ndt-list',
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
    QualityTabs,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle" />
      <app-quality-tabs />
      @if (store.listError(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="store.load()" /></div>
      } @else {
        <app-data-grid
          stateKey="ndt"
          csvFileName="ndt-register"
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
              <mat-label>{{ text.ndtSearch }}</mat-label>
              <input matInput type="search" formControlName="search" autocomplete="off" />
            </mat-form-field>
            <mat-form-field subscriptSizing="dynamic">
              <mat-label>Result</mat-label>
              <mat-select formControlName="result">
                <mat-option value="">{{ text.allResults }}</mat-option>
                @for (r of results; track r) {
                  <mat-option [value]="r">{{ resultConfig[r].label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field subscriptSizing="dynamic">
              <mat-label>Method</mat-label>
              <mat-select formControlName="method">
                <mat-option value="">{{ text.allMethods }}</mat-option>
                @for (m of methods; track m) {
                  <mat-option [value]="m">{{ methodLabels[m] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
          <app-empty-state
            gridEmpty
            icon="biotech"
            [title]="text.ndtEmpty"
            [message]="text.emptyMessage"
          />
        </app-data-grid>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NdtList {
  protected readonly store = inject(NdtStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.quality;
  protected readonly results = Object.values(NdtResult);
  protected readonly resultConfig = NDT_RESULT_CONFIG;
  protected readonly methods = Object.values(NdtMethod);
  protected readonly methodLabels = NDT_METHOD_LABELS;
  protected readonly canRecord = computed(() => this.permissions.can(Permission.NdtRecord));
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    result: this.fb.control<NdtResult | ''>(this.store.listQuery().filters?.result ?? ''),
    method: this.fb.control<NdtMethod | ''>(this.store.listQuery().filters?.method ?? ''),
  });
  protected readonly columns: ColDef<NdtRow>[] = [
    keyColumn<NdtRow>('reportNo', 'Report no.', { width: 150 }),
    textColumn<NdtRow>('spoolNo', 'Spool no.', { width: 140 }),
    textColumn<NdtRow>('jointNo', 'Joint', { width: 90 }),
    labelColumn<NdtRow>('method', 'Method', NDT_METHOD_LABELS, { width: 190 }),
    statusColumn<NdtRow>('result', 'Result', NDT_RESULT_CONFIG, { width: 140 }),
    textColumn<NdtRow>('defect', 'Defect', { width: 180 }),
    textColumn<NdtRow>('inspector', 'Inspector', { width: 230 }),
    dateColumn<NdtRow>('requestedAt', 'Requested'),
    dateColumn<NdtRow>('inspectedAt', 'Inspected'),
  ];

  constructor() {
    this.store.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.result.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((result) => this.store.setFilters({ result: result || undefined }));
    this.filters.controls.method.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((method) => this.store.setFilters({ method: method || undefined }));
  }

  /** Pending reports open the result dialog; others open the spool. */
  protected open(row: NdtRow): void {
    if (this.canRecord() && this.store.recordRule(row).allowed) {
      this.dialog.open<NdtResultDialog, NdtResultDialogData>(NdtResultDialog, {
        data: { row, store: this.store },
        width: '480px',
      });
    } else {
      this.router.navigate(APP_LINKS.spoolDetail(row.spoolId));
    }
  }
}
