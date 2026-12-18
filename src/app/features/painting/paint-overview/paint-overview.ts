import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import {
  APP_LINKS,
  MESSAGES,
  PAINT_RESULT_CONFIG,
  PAINT_STAGE_CONFIG,
  PAINT_STEP_CONFIG,
} from '@core/constants';
import { PaintResult, Permission } from '@core/enums';
import { PaintDelivery, PaintTotals } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { formatDate, formatRelative } from '@core/utils/date.utils';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { StatCard } from '@shared/components/stat-card/stat-card';
import { StatusChip } from '@shared/components/status-chip/status-chip';
import { PaintOverviewStore } from '../paint-overview.store';
import { buildDeliveryColumns, buildTypeColumns } from './paint-overview.columns';

const KG_PER_TONNE = 1000;

function totalsText(t: PaintTotals): string {
  return MESSAGES.paint.totals(
    t.pieces,
    (t.weightKg / KG_PER_TONNE).toFixed(1),
    t.areaM2.toLocaleString('en', { maximumFractionDigits: 0 }),
  );
}

@Component({
  selector: 'app-paint-overview',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    PageHeader,
    StatCard,
    StatusChip,
    DataGrid,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './paint-overview.html',
  styleUrl: './paint-overview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintOverview {
  protected readonly store = inject(PaintOverviewStore);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);

  protected readonly text = MESSAGES.paint;
  protected readonly links = APP_LINKS;
  protected readonly typeColumns = buildTypeColumns();
  protected readonly deliveryColumns = buildDeliveryColumns();
  protected readonly canReceive = computed(() => this.permissions.can(Permission.PaintReceive));
  protected readonly canRecord = computed(
    () =>
      this.permissions.can(Permission.PaintRecord) ||
      this.permissions.can(Permission.PaintDispatch),
  );
  protected readonly project = inject(NonNullableFormBuilder).control(this.store.projectId());

  protected readonly cards = computed(() => {
    const s = this.store.summary();
    return s
      ? {
          received: { value: this.text.itemCount(s.received.items), hint: totalsText(s.received) },
          inShop: { value: this.text.itemCount(s.inShop.items), hint: totalsText(s.inShop) },
          ready: { value: this.text.itemCount(s.ready.items), hint: totalsText(s.ready) },
          dispatched: {
            value: this.text.itemCount(s.dispatched.items),
            hint: totalsText(s.dispatched),
          },
          rework: this.text.itemCount(s.rework),
          reworkCount: s.rework,
        }
      : null;
  });

  protected readonly stages = computed(() =>
    (this.store.summary()?.byStage ?? []).map((s) => ({
      ...s,
      config: PAINT_STAGE_CONFIG[s.stage],
      hint: totalsText(s),
      query: { stage: s.stage, project: this.store.projectId() || null },
    })),
  );

  protected readonly activity = computed(() =>
    (this.store.summary()?.activity ?? []).map((a) => ({
      ...a,
      label: PAINT_STEP_CONFIG[a.step].label,
      icon: PAINT_STEP_CONFIG[a.step].icon,
      rejected: a.result === PaintResult.Rejected ? PAINT_RESULT_CONFIG[a.result] : undefined,
      count: this.text.itemCount(a.items),
      marks: a.items > a.marks.length ? `${a.marks.join(', ')} …` : a.marks.join(', '),
      when: `${formatDate(a.doneOn)} · ${formatRelative(a.doneOn)}`,
    })),
  );

  constructor() {
    this.store.loadProjects();
    this.store.load();
    this.project.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((projectId) => this.store.setProject(projectId));
  }

  protected openDelivery(row: PaintDelivery): void {
    this.router.navigate(APP_LINKS.paintItems, { queryParams: { q: row.deliveryNoteNo } });
  }
}
