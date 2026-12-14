import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import {
  APP_LINKS,
  MESSAGES,
  SPOOL_STATUS_CONFIG,
  WELDER_EXPIRY_WARNING_DAYS,
} from '@core/constants';
import { Permission } from '@core/enums';
import { PermissionService } from '@core/services/permission.service';
import { formatDate, formatRelative } from '@core/utils/date.utils';
import { daysUntilExpiry } from '@core/utils/rules/welding.rules';
import { BarChart } from '@shared/components/bar-chart/bar-chart';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { StatCard } from '@shared/components/stat-card/stat-card';
import { StatusChip } from '@shared/components/status-chip/status-chip';
import { DashboardStore } from '../dashboard.store';

const KG_PER_TONNE = 1000;

@Component({
  selector: 'app-dashboard-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeader,
    StatCard,
    StatusChip,
    BarChart,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  protected readonly store = inject(DashboardStore);
  private readonly permissions = inject(PermissionService);
  protected readonly canViewReports = computed(() => this.permissions.can(Permission.ReportView));
  protected readonly canViewWelders = computed(() => this.permissions.can(Permission.WeldingView));
  protected readonly text = MESSAGES.dashboard;
  protected readonly links = APP_LINKS;
  protected readonly statusConfig = SPOOL_STATUS_CONFIG;
  protected readonly warningDays = WELDER_EXPIRY_WARNING_DAYS;

  protected readonly tonnage = computed(() => {
    const s = this.store.summary();
    return s ? `${(s.dispatchedWeightKg / KG_PER_TONNE).toFixed(1)} t` : '';
  });
  protected readonly tonnageHint = computed(() => {
    const s = this.store.summary();
    return s ? `of ${(s.totalWeightKg / KG_PER_TONNE).toFixed(1)} t total` : '';
  });
  protected readonly welders = computed(() => {
    const today = new Date();
    return (this.store.summary()?.expiringWelders ?? []).map((w) => ({
      ...w,
      daysLeft: daysUntilExpiry(w, today),
      expires: formatDate(w.expiresOn),
    }));
  });
  protected readonly activity = computed(() =>
    (this.store.summary()?.recentActivity ?? []).map((a) => ({
      ...a,
      when: formatRelative(a.at),
      config: SPOOL_STATUS_CONFIG[a.status],
    })),
  );

  constructor() {
    this.store.load();
  }
}
