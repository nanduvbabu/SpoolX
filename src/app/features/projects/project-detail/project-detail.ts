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
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import {
  APP_LINKS,
  isDepartmentEnabled,
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  PROJECT_STATUS_CONFIG,
  SPOOL_STATUS_CONFIG,
} from '@core/constants';
import { Department, Permission } from '@core/enums';
import { Breadcrumb, Spool } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { formatDate } from '@core/utils/date.utils';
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
import { Fact, FactList } from '@shared/components/fact-list/fact-list';
import { PageHeader } from '@shared/components/page-header/page-header';
import { StatCard } from '@shared/components/stat-card/stat-card';
import { StatusChip } from '@shared/components/status-chip/status-chip';
import { ProjectsStore } from '../projects.store';

@Component({
  selector: 'app-project-detail',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeader,
    StatusChip,
    StatCard,
    FactList,
    DataGrid,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './project-detail.html',
  styleUrl: './project-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(ProjectsStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.projects;
  protected readonly links = APP_LINKS;
  protected readonly fabrication = isDepartmentEnabled(Department.Fabrication);
  protected readonly painting = isDepartmentEnabled(Department.Painting);
  protected readonly project = this.store.selected;
  protected readonly canEdit = computed(() => this.permissions.can(Permission.ProjectManage));
  protected readonly statusConfig = computed(() => {
    const p = this.project();
    return p ? PROJECT_STATUS_CONFIG[p.status] : undefined;
  });
  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: this.text.title, link: APP_LINKS.projects },
    { label: this.project()?.code ?? '' },
  ]);
  protected readonly facts = computed<readonly Fact[]>(() => {
    const p = this.project();
    return p
      ? [
          { label: 'Client', value: p.client },
          { label: 'Site', value: p.site },
          { label: 'Purchase order', value: p.poNumber },
          { label: 'Project manager', value: p.manager },
          { label: 'Start', value: formatDate(p.startDate) },
          { label: 'Due', value: formatDate(p.dueDate) },
        ]
      : [];
  });

  protected readonly spoolColumns: ColDef<Spool>[] = [
    keyColumn<Spool>('spoolNo', 'Spool no.'),
    textColumn<Spool>('lineNo', 'Line no.', { width: 190 }),
    statusColumn<Spool>('status', 'Status', SPOOL_STATUS_CONFIG, { width: 190 }),
    numberColumn<Spool>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    labelColumn<Spool>('material', 'Material', MATERIAL_GRADE_LABELS, { width: 190 }),
    numberColumn<Spool>('weightKg', 'Weight', { suffix: ' kg' }),
    dateColumn<Spool>('requiredDate', 'Required'),
  ];

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadProject(id));
    });
  }

  protected openSpool(spool: Spool): void {
    this.router.navigate(APP_LINKS.spoolDetail(spool.id));
  }
}
