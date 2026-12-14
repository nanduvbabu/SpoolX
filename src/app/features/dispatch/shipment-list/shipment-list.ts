import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import { APP_LINKS, MESSAGES, SEARCH_DEBOUNCE_MS, SHIPMENT_STATUS_CONFIG } from '@core/constants';
import { Permission, ShipmentStatus } from '@core/enums';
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
import { DispatchStore, ShipmentListRow } from '../dispatch.store';

@Component({
  selector: 'app-shipment-list',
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
  templateUrl: './shipment-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipmentList {
  protected readonly store = inject(DispatchStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.dispatch;
  protected readonly links = APP_LINKS;
  protected readonly statuses = Object.values(ShipmentStatus);
  protected readonly statusConfig = SHIPMENT_STATUS_CONFIG;
  protected readonly canCreate = computed(() => this.permissions.can(Permission.ShipmentManage));
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    status: this.fb.control<ShipmentStatus | ''>(this.store.listQuery().filters?.status ?? ''),
    projectId: this.fb.control(this.store.listQuery().filters?.projectId ?? ''),
  });
  protected readonly columns: ColDef<ShipmentListRow>[] = [
    keyColumn<ShipmentListRow>('shipmentNo', 'Shipment no.', { width: 150 }),
    textColumn<ShipmentListRow>('projectCode', 'Project', { width: 100, sortable: false }),
    textColumn<ShipmentListRow>('destination', 'Destination', { width: 300 }),
    statusColumn<ShipmentListRow>('status', 'Status', SHIPMENT_STATUS_CONFIG, { width: 140 }),
    numberColumn<ShipmentListRow>('spoolCount', 'Spools', { width: 100, sortable: false }),
    numberColumn<ShipmentListRow>('totalWeightKg', 'Weight', {
      suffix: ' kg',
      width: 120,
      sortable: false,
    }),
    textColumn<ShipmentListRow>('vehicleNo', 'Vehicle', { width: 140 }),
    textColumn<ShipmentListRow>('driverName', 'Driver', { width: 160 }),
    dateColumn<ShipmentListRow>('plannedDate', 'Planned'),
    dateColumn<ShipmentListRow>('dispatchedAt', 'Dispatched'),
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

  protected open(row: ShipmentListRow): void {
    this.router.navigate(APP_LINKS.shipmentDetail(row.id));
  }

  protected clear(): void {
    this.filters.setValue({ search: '', status: '', projectId: '' });
  }
}
