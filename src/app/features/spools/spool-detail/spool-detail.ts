import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { APP_LINKS, MATERIAL_GRADE_LABELS, MESSAGES, SPOOL_STATUS_CONFIG } from '@core/constants';
import { Permission } from '@core/enums';
import { Breadcrumb } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { formatDate } from '@core/utils/date.utils';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { QrCode } from '@shared/components/qr-code/qr-code';
import { StatusChip } from '@shared/components/status-chip/status-chip';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import { StatusLabelPipe } from '@shared/pipes/status-label.pipe';
import { filter, switchMap } from 'rxjs';
import { SpoolTimeline } from '../components/spool-timeline/spool-timeline';
import { SpoolsStore } from '../spools.store';
import { buildJointColumns } from './spool-joints.columns';

interface Fact {
  readonly label: string;
  readonly value: string;
}

@Component({
  selector: 'app-spool-detail',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTabsModule,
    MatTooltipModule,
    PageHeader,
    StatusChip,
    QrCode,
    DataGrid,
    EmptyState,
    ErrorState,
    SpoolTimeline,
    AppDatePipe,
    StatusLabelPipe,
  ],
  templateUrl: './spool-detail.html',
  styleUrl: './spool-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpoolDetail {
  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly store = inject(SpoolsStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = MESSAGES.spools;
  protected readonly common = MESSAGES.common;
  protected readonly links = APP_LINKS;
  protected readonly jointColumns = buildJointColumns();
  protected readonly statusMap = SPOOL_STATUS_CONFIG;

  protected readonly spool = this.store.selected;
  protected readonly rules = this.store.selectedRules;
  protected readonly statusConfig = computed(() => {
    const spool = this.spool();
    return spool ? SPOOL_STATUS_CONFIG[spool.status] : undefined;
  });

  protected readonly canEdit = computed(
    () => this.permissions.can(Permission.SpoolEdit) && !!this.rules()?.edit.allowed,
  );
  protected readonly canDelete = computed(
    () => this.permissions.can(Permission.SpoolDelete) && !!this.rules()?.delete.allowed,
  );
  protected readonly mayAdvance = computed(() => this.permissions.can(Permission.SpoolAdvance));
  protected readonly canAdvance = computed(
    () => this.mayAdvance() && !!this.rules()?.advance.allowed && !!this.rules()?.next,
  );

  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: this.text.title, link: APP_LINKS.spools },
    { label: this.spool()?.spoolNo ?? '' },
  ]);

  protected readonly qrValue = computed(() => {
    const spool = this.spool();
    return spool ? `SPOOLX:${spool.spoolNo}:${spool.id}` : '';
  });

  protected readonly facts = computed<readonly Fact[]>(() => {
    const spool = this.spool();
    if (!spool) {
      return [];
    }
    const project = this.store.selectedProject();
    return [
      { label: 'Project', value: project ? `${project.code} · ${project.name}` : '' },
      { label: 'Client', value: project?.client ?? '' },
      { label: 'Line no.', value: spool.lineNo },
      { label: 'ISO drawing', value: `${spool.isoDrawingNo} (Rev ${spool.revision})` },
      { label: 'Size / schedule', value: `${spool.sizeInch}" · ${spool.schedule}` },
      { label: 'Material', value: MATERIAL_GRADE_LABELS[spool.material] },
      { label: 'Weight', value: `${spool.weightKg.toLocaleString()} kg` },
      { label: 'Joints', value: `${spool.jointsWelded} of ${spool.jointCount} welded` },
      { label: 'NDT required', value: `${spool.ndtPercent}%` },
      { label: 'Bay', value: spool.bay },
      { label: 'Required by', value: formatDate(spool.requiredDate) },
      { label: 'Created', value: formatDate(spool.createdAt) },
    ];
  });

  constructor() {
    this.store.loadProjects();
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadSpool(id));
    });
  }

  protected reload(): void {
    this.store.loadSpool(this.id());
  }

  protected advance(): void {
    const spool = this.spool();
    if (spool && this.canAdvance()) {
      this.store
        .advance(spool)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ error: () => undefined });
    }
  }

  protected remove(): void {
    const spool = this.spool();
    if (!spool) {
      return;
    }
    this.confirm
      .confirm({
        title: this.text.deleteTitle,
        message: this.text.deleteMessage(spool.spoolNo),
        confirmLabel: this.common.delete,
        destructive: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.store.delete(spool)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.router.navigate(APP_LINKS.spools),
        error: () => undefined,
      });
  }
}
