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
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  WELD_JOINT_STATUS_CONFIG,
  WELD_PROCESS_LABELS,
  WELDER_STATUS_CONFIG,
} from '@core/constants';
import { Permission } from '@core/enums';
import { Breadcrumb, WeldLogEntry } from '@core/models';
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
import { WeldersStore } from '../welders.store';

@Component({
  selector: 'app-welder-detail',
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
  template: `
    <div class="page">
      @if (store.detailError(); as error) {
        <div class="card">
          <app-error-state
            [title]="text.notFound"
            [message]="error.message"
            (retry)="store.loadWelder(id())"
          />
        </div>
      } @else if (welder(); as w) {
        <app-page-header
          [title]="w.code + ' · ' + w.fullName"
          [subtitle]="w.certificateNo"
          [breadcrumbs]="breadcrumbs()"
        >
          <app-status-chip headerBadge [config]="statusConfig[w.status]" />
          @if (canManage()) {
            <a mat-stroked-button [routerLink]="links.welderEdit(w.id)"
              ><mat-icon>edit</mat-icon>Edit</a
            >
          }
        </app-page-header>
        <div class="stat-grid">
          <app-stat-card label="Welds" [value]="w.welds" icon="local_fire_department" tone="info" />
          <app-stat-card
            label="Repair rate"
            [value]="w.repairRatePercent + '%'"
            icon="build"
            [tone]="w.repairRatePercent > 5 ? 'danger' : 'success'"
          />
          <app-stat-card
            label="Qualification"
            [value]="w.daysLeft < 0 ? 'Expired' : w.daysLeft + ' days'"
            icon="verified"
            [tone]="statusConfig[w.status].colorToken"
            [hint]="'Expires ' + expires()"
          />
        </div>
        <div class="card">
          <h2 class="section-title">Qualification</h2>
          <app-fact-list [facts]="facts()" />
        </div>
        <div>
          <h2 class="section-title">{{ text.recentWelds }}</h2>
          <app-data-grid
            stateKey="welder-welds"
            [csvFileName]="w.code + '-welds'"
            rowIdField="id"
            [columnDefs]="columns"
            [rows]="store.welds()"
            [total]="store.welds().length"
            [loading]="store.detailLoading()"
            [paginated]="false"
            [height]="480"
            (rowClicked)="openSpool($event)"
          >
            <app-empty-state gridEmpty icon="local_fire_department" [title]="text.noWelds" />
          </app-data-grid>
        </div>
      } @else {
        <mat-progress-bar mode="indeterminate" />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelderDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(WeldersStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.welders;
  protected readonly links = APP_LINKS;
  protected readonly statusConfig = WELDER_STATUS_CONFIG;
  protected readonly welder = this.store.selected;
  protected readonly canManage = computed(() => this.permissions.can(Permission.WelderManage));
  protected readonly expires = computed(() => formatDate(this.welder()?.expiresOn));
  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: this.text.title, link: APP_LINKS.welders },
    { label: this.welder()?.code ?? '' },
  ]);
  protected readonly facts = computed<readonly Fact[]>(() => {
    const w = this.welder();
    return w
      ? [
          { label: 'Processes', value: w.processes.map((p) => WELD_PROCESS_LABELS[p]).join(', ') },
          {
            label: 'Qualified materials',
            value: w.qualifiedGrades.map((g) => MATERIAL_GRADE_LABELS[g]).join(', '),
          },
          { label: 'Certificate', value: w.certificateNo },
          { label: 'Qualified on', value: formatDate(w.qualifiedOn) },
          { label: 'Expires on', value: formatDate(w.expiresOn) },
          { label: 'Nationality', value: w.nationality },
          { label: 'Active', value: w.active ? 'Yes' : 'No' },
        ]
      : [];
  });
  protected readonly columns: ColDef<WeldLogEntry>[] = [
    keyColumn<WeldLogEntry>('spoolNo', 'Spool no.'),
    textColumn<WeldLogEntry>('jointNo', 'Joint', { width: 90 }),
    labelColumn<WeldLogEntry>('material', 'Material', MATERIAL_GRADE_LABELS, { width: 190 }),
    numberColumn<WeldLogEntry>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    textColumn<WeldLogEntry>('wpsNo', 'WPS', { width: 140 }),
    statusColumn<WeldLogEntry>('status', 'Status', WELD_JOINT_STATUS_CONFIG, { width: 150 }),
    dateColumn<WeldLogEntry>('weldedAt', 'Welded on'),
  ];

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadWelder(id));
    });
  }

  protected openSpool(row: WeldLogEntry): void {
    this.router.navigate(APP_LINKS.spoolDetail(row.spoolId));
  }
}
