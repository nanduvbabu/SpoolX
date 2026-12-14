import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import {
  APP_LINKS,
  MESSAGES,
  SEARCH_DEBOUNCE_MS,
  WELD_PROCESS_LABELS,
  WELDER_STATUS_CONFIG,
} from '@core/constants';
import { Permission } from '@core/enums';
import { PermissionService } from '@core/services/permission.service';
import {
  dateColumn,
  keyColumn,
  numberColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { WeldersTabs } from '../components/welders-tabs/welders-tabs';
import { WelderRow, WeldersStore } from '../welders.store';

@Component({
  selector: 'app-welder-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    PageHeader,
    DataGrid,
    EmptyState,
    ErrorState,
    WeldersTabs,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle">
        @if (canManage()) {
          <a mat-flat-button [routerLink]="links.welderCreate"
            ><mat-icon>add</mat-icon>{{ text.create }}</a
          >
        }
      </app-page-header>
      <app-welders-tabs />
      @if (store.listError(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="store.load()" /></div>
      } @else {
        <app-data-grid
          stateKey="welders"
          csvFileName="welders"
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
          <div gridToolbar class="grid-filters">
            <mat-form-field class="grow" subscriptSizing="dynamic">
              <mat-icon matPrefix>search</mat-icon>
              <mat-label>{{ text.searchPlaceholder }}</mat-label>
              <input matInput type="search" [formControl]="search" autocomplete="off" />
            </mat-form-field>
          </div>
          <app-empty-state
            gridEmpty
            icon="engineering"
            [title]="text.emptyTitle"
            [message]="text.emptyMessage"
          />
        </app-data-grid>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelderList {
  protected readonly store = inject(WeldersStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.welders;
  protected readonly links = APP_LINKS;
  protected readonly canManage = computed(() => this.permissions.can(Permission.WelderManage));
  protected readonly search = inject(NonNullableFormBuilder).control(
    this.store.listQuery().search ?? '',
  );
  protected readonly columns: ColDef<WelderRow>[] = [
    keyColumn<WelderRow>('code', 'Welder', { width: 110 }),
    textColumn<WelderRow>('fullName', 'Name', { width: 190 }),
    textColumn<WelderRow>('processes', 'Processes', {
      width: 180,
      sortable: false,
      valueFormatter: (p) =>
        ((p.value as WelderRow['processes']) ?? []).map((x) => WELD_PROCESS_LABELS[x]).join(', '),
    }),
    statusColumn<WelderRow>('status', 'Qualification', WELDER_STATUS_CONFIG, {
      width: 170,
      sortable: false,
    }),
    dateColumn<WelderRow>('expiresOn', 'Expires'),
    numberColumn<WelderRow>('daysLeft', 'Days left', { width: 110, sortable: false }),
    numberColumn<WelderRow>('welds', 'Welds', { width: 100, sortable: false }),
    numberColumn<WelderRow>('repairRatePercent', 'Repair rate', {
      suffix: '%',
      decimals: 1,
      width: 120,
      sortable: false,
    }),
    textColumn<WelderRow>('certificateNo', 'Certificate', { width: 150 }),
    textColumn<WelderRow>('nationality', 'Nationality', { width: 130, hide: true }),
  ];

  constructor() {
    this.store.load();
    this.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
  }

  protected open(row: WelderRow): void {
    this.router.navigate(APP_LINKS.welderDetail(row.id));
  }
}
