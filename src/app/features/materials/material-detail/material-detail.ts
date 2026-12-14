import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import {
  APP_LINKS,
  HEAT_STATUS_CONFIG,
  MATERIAL_FORM_LABELS,
  MATERIAL_GRADE_LABELS,
  MATERIAL_UNIT_LABELS,
  MESSAGES,
} from '@core/constants';
import { HeatStatus, Permission } from '@core/enums';
import { Breadcrumb, MaterialIssueRow } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { formatDate } from '@core/utils/date.utils';
import { remainingQuantity } from '@core/utils/rules/material.rules';
import {
  dateColumn,
  keyColumn,
  numberColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { Fact, FactList } from '@shared/components/fact-list/fact-list';
import { PageHeader } from '@shared/components/page-header/page-header';
import { StatCard } from '@shared/components/stat-card/stat-card';
import { StatusChip } from '@shared/components/status-chip/status-chip';
import { IssueDialog, IssueDialogData } from '../components/issue-dialog/issue-dialog';
import { MaterialsStore } from '../materials.store';

@Component({
  selector: 'app-material-detail',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTooltipModule,
    PageHeader,
    StatusChip,
    StatCard,
    FactList,
    DataGrid,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './material-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaterialDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(MaterialsStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.materials;
  protected readonly heat = this.store.selected;
  protected readonly statuses = HeatStatus;
  protected readonly canInspect = computed(() => this.permissions.can(Permission.MaterialInspect));
  protected readonly canIssue = computed(() => this.permissions.can(Permission.MaterialIssue));
  protected readonly issueRule = this.store.selectedIssueRule;
  protected readonly statusConfig = computed(() => {
    const h = this.heat();
    return h ? HEAT_STATUS_CONFIG[h.status] : undefined;
  });
  protected readonly unit = computed(() => {
    const h = this.heat();
    return h ? MATERIAL_UNIT_LABELS[h.unit] : '';
  });
  protected readonly remaining = computed(() => {
    const h = this.heat();
    return h ? remainingQuantity(h) : 0;
  });
  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: this.text.title, link: APP_LINKS.materials },
    { label: this.heat()?.heatNo ?? '' },
  ]);
  protected readonly facts = computed<readonly Fact[]>(() => {
    const h = this.heat();
    const project = this.store.selectedProject();
    return h
      ? [
          { label: 'Project', value: project ? `${project.code} · ${project.name}` : '' },
          { label: 'Grade', value: MATERIAL_GRADE_LABELS[h.grade] },
          { label: 'Item', value: `${MATERIAL_FORM_LABELS[h.form]} ${h.sizeInch}" ${h.schedule}` },
          { label: 'Supplier', value: h.supplier },
          { label: 'Purchase order', value: h.poNumber },
          { label: 'MTC no.', value: h.mtcNo },
          { label: 'Location', value: h.location },
          { label: 'Received', value: formatDate(h.receivedAt) },
          { label: 'Remarks', value: h.remarks },
        ]
      : [];
  });
  protected readonly issueColumns: ColDef<MaterialIssueRow>[] = [
    keyColumn<MaterialIssueRow>('spoolNo', 'Spool no.'),
    numberColumn<MaterialIssueRow>('quantity', 'Quantity'),
    textColumn<MaterialIssueRow>('issuedBy', 'Issued by', { width: 180 }),
    dateColumn<MaterialIssueRow>('issuedAt', 'Issued on'),
  ];

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadHeat(id));
    });
  }

  protected setStatus(status: HeatStatus): void {
    const heat = this.heat();
    if (heat) this.store.setStatus(heat, status);
  }

  protected openIssue(): void {
    const heat = this.heat();
    if (heat) {
      this.dialog.open<IssueDialog, IssueDialogData>(IssueDialog, {
        data: { heat, store: this.store },
        width: '480px',
      });
    }
  }

  protected openSpool(row: MaterialIssueRow): void {
    this.router.navigate(APP_LINKS.spoolDetail(row.spoolId));
  }
}
