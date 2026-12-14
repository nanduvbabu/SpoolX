import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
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
  NCR_SEVERITY_CONFIG,
  NCR_STATUS_CONFIG,
  SEARCH_DEBOUNCE_MS,
} from '@core/constants';
import { NcrStatus, Permission } from '@core/enums';
import { NcrRow } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import {
  dateColumn,
  keyColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import {
  CloseNcrDialog,
  CloseNcrDialogData,
} from '../components/close-ncr-dialog/close-ncr-dialog';
import { NcrDialog } from '../components/ncr-dialog/ncr-dialog';
import { QualityTabs } from '../components/quality-tabs/quality-tabs';
import { NcrStore } from '../quality.stores';

@Component({
  selector: 'app-ncr-list',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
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
      <app-page-header [title]="text.title" [subtitle]="text.subtitle">
        @if (canManage()) {
          <button mat-flat-button type="button" (click)="raise()">
            <mat-icon>report</mat-icon>{{ text.raiseNcr }}
          </button>
        }
      </app-page-header>
      <app-quality-tabs />
      @if (store.listError(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="store.load()" /></div>
      } @else {
        <app-data-grid
          stateKey="ncrs"
          csvFileName="ncr-register"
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
              <mat-label>{{ text.ncrSearch }}</mat-label>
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
          </div>
          <app-empty-state
            gridEmpty
            icon="report"
            [title]="text.ncrEmpty"
            [message]="text.emptyMessage"
          />
        </app-data-grid>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NcrList {
  protected readonly store = inject(NcrStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.quality;
  protected readonly statuses = Object.values(NcrStatus);
  protected readonly statusConfig = NCR_STATUS_CONFIG;
  protected readonly canManage = computed(() => this.permissions.can(Permission.NcrManage));
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    status: this.fb.control<NcrStatus | ''>(this.store.listQuery().filters?.status ?? ''),
  });
  protected readonly columns: ColDef<NcrRow>[] = [
    keyColumn<NcrRow>('ncrNo', 'NCR no.', { width: 130 }),
    textColumn<NcrRow>('spoolNo', 'Spool no.', { width: 140 }),
    textColumn<NcrRow>('title', 'Title', { width: 280, minWidth: 200 }),
    statusColumn<NcrRow>('severity', 'Severity', NCR_SEVERITY_CONFIG, { width: 130 }),
    statusColumn<NcrRow>('status', 'Status', NCR_STATUS_CONFIG, { width: 130 }),
    textColumn<NcrRow>('raisedBy', 'Raised by', { width: 220 }),
    dateColumn<NcrRow>('raisedAt', 'Raised'),
    dateColumn<NcrRow>('closedAt', 'Closed'),
    textColumn<NcrRow>('correctiveAction', 'Corrective action', { width: 240, hide: true }),
  ];

  constructor() {
    this.store.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.store.setFilters({ status: status || undefined }));
  }

  protected raise(): void {
    this.dialog.open(NcrDialog, { data: this.store, width: '520px' });
  }

  /** Open NCRs open the close dialog; closed ones open their spool. */
  protected open(row: NcrRow): void {
    if (this.canManage() && this.store.closeRule(row).allowed) {
      this.dialog.open<CloseNcrDialog, CloseNcrDialogData>(CloseNcrDialog, {
        data: { row, store: this.store },
        width: '520px',
      });
    } else {
      this.router.navigate(APP_LINKS.spoolDetail(row.spoolId));
    }
  }
}
