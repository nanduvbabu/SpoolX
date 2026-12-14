import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MESSAGES } from '@core/constants';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { ReportsStore } from '../reports.store';
import {
  NDT_SUMMARY_COLUMNS,
  PROJECT_STATUS_COLUMNS,
  WELDER_PERFORMANCE_COLUMNS,
} from './report-page.columns';

const REPORT_GRID_HEIGHT = 520;

@Component({
  selector: 'app-report-page',
  imports: [MatTabsModule, PageHeader, DataGrid, EmptyState, ErrorState],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle" />
      @if (store.error(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="store.load()" /></div>
      } @else {
        <mat-tab-group
          mat-stretch-tabs="false"
          animationDuration="0ms"
          [selectedIndex]="tab()"
          (selectedIndexChange)="tab.set($event)"
        >
          <mat-tab [label]="text.tabs.projects">
            <div class="tab-body">
              <app-data-grid
                stateKey="report-projects"
                csvFileName="project-status"
                rowIdField="projectId"
                [columnDefs]="projectColumns"
                [rows]="store.projects()"
                [total]="store.projects().length"
                [loading]="store.loading()"
                [paginated]="false"
                [height]="height"
              >
                <app-empty-state gridEmpty icon="folder_off" title="No projects" />
              </app-data-grid>
            </div>
          </mat-tab>
          <mat-tab [label]="text.tabs.welders">
            <div class="tab-body">
              <app-data-grid
                stateKey="report-welders"
                csvFileName="welder-performance"
                rowIdField="welderCode"
                [columnDefs]="welderColumns"
                [rows]="store.welders()"
                [total]="store.welders().length"
                [loading]="store.loading()"
                [paginated]="false"
                [height]="height"
              >
                <app-empty-state gridEmpty icon="engineering" title="No welds recorded" />
              </app-data-grid>
            </div>
          </mat-tab>
          <mat-tab [label]="text.tabs.ndt">
            <div class="tab-body">
              <app-data-grid
                stateKey="report-ndt"
                csvFileName="ndt-summary"
                rowIdField="method"
                [columnDefs]="ndtColumns"
                [rows]="store.ndt()"
                [total]="store.ndt().length"
                [loading]="store.loading()"
                [paginated]="false"
                [height]="height"
              >
                <app-empty-state gridEmpty icon="biotech" title="No NDT records" />
              </app-data-grid>
            </div>
          </mat-tab>
        </mat-tab-group>
      }
    </div>
  `,
  styles: `
    .tab-body {
      padding-block-start: var(--space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportPage {
  protected readonly store = inject(ReportsStore);
  protected readonly text = MESSAGES.reports;
  protected readonly tab = signal(0);
  protected readonly height = REPORT_GRID_HEIGHT;
  protected readonly projectColumns = PROJECT_STATUS_COLUMNS;
  protected readonly welderColumns = WELDER_PERFORMANCE_COLUMNS;
  protected readonly ndtColumns = NDT_SUMMARY_COLUMNS;

  constructor() {
    this.store.load();
  }
}
