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
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  SEARCH_DEBOUNCE_MS,
  WELD_JOINT_STATUS_CONFIG,
  WELD_TYPE_LABELS,
} from '@core/constants';
import { Permission, WeldJointStatus } from '@core/enums';
import { WeldLogEntry } from '@core/models';
import { NotificationService } from '@core/services/notification.service';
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
import { LogWeldDialog, LogWeldDialogData } from '../components/log-weld-dialog/log-weld-dialog';
import { WeldingStore } from '../welding.store';

@Component({
  selector: 'app-weld-list',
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
  ],
  templateUrl: './weld-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeldList {
  protected readonly store = inject(WeldingStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.welding;
  protected readonly statuses = Object.values(WeldJointStatus);
  protected readonly statusConfig = WELD_JOINT_STATUS_CONFIG;
  protected readonly canLog = computed(() => this.permissions.can(Permission.WeldLog));
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    status: this.fb.control<WeldJointStatus | ''>(this.store.listQuery().filters?.status ?? ''),
    welderCode: this.fb.control(this.store.listQuery().filters?.welderCode ?? ''),
  });
  protected readonly columns: ColDef<WeldLogEntry>[] = [
    keyColumn<WeldLogEntry>('spoolNo', 'Spool no.'),
    textColumn<WeldLogEntry>('jointNo', 'Joint', { width: 90 }),
    labelColumn<WeldLogEntry>('weldType', 'Type', WELD_TYPE_LABELS, { width: 110 }),
    numberColumn<WeldLogEntry>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    labelColumn<WeldLogEntry>('material', 'Material', MATERIAL_GRADE_LABELS, {
      width: 190,
      sortable: false,
    }),
    statusColumn<WeldLogEntry>('status', 'Status', WELD_JOINT_STATUS_CONFIG, { width: 160 }),
    textColumn<WeldLogEntry>('welderCode', 'Welder', { width: 100 }),
    textColumn<WeldLogEntry>('wpsNo', 'WPS', { width: 140 }),
    numberColumn<WeldLogEntry>('repairCount', 'Repairs', {
      width: 100,
      cellClassRules: { 'cell-warn': (p) => Number(p.value) > 0 },
    }),
    dateColumn<WeldLogEntry>('weldedAt', 'Welded on'),
  ];

  constructor() {
    this.store.load();
    this.store.loadReferences();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.store.setFilters({ status: status || undefined }));
    this.filters.controls.welderCode.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((welderCode) => this.store.setFilters({ welderCode: welderCode || undefined }));
  }

  /** Weldable joints open the log dialog; others open their spool. */
  protected open(joint: WeldLogEntry): void {
    if (this.canLog() && this.store.jointRule(joint).allowed) {
      this.dialog.open<LogWeldDialog, LogWeldDialogData>(LogWeldDialog, {
        data: { joint, store: this.store },
        width: '480px',
      });
    } else {
      this.router.navigate(APP_LINKS.spoolDetail(joint.spoolId));
    }
  }

  protected showReadyJoints(): void {
    this.filters.controls.status.setValue(WeldJointStatus.FitUpDone);
    this.notifications.info(this.text.selectJoint);
  }

  protected clear(): void {
    this.filters.setValue({ search: '', status: '', welderCode: '' });
  }
}
