import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ColDef } from 'ag-grid-community';
import {
  ACTIVE_STATUS_CONFIG,
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  WELD_PROCESS_LABELS,
} from '@core/constants';
import { Wps } from '@core/models';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { WeldersTabs } from '../components/welders-tabs/welders-tabs';
import { WeldersStore } from '../welders.store';

const APPROVAL = {
  true: { ...ACTIVE_STATUS_CONFIG.true, label: 'Approved' },
  false: { ...ACTIVE_STATUS_CONFIG.false, label: 'Draft' },
};

@Component({
  selector: 'app-wps-list',
  imports: [PageHeader, DataGrid, EmptyState, WeldersTabs],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle" />
      <app-welders-tabs />
      <app-data-grid
        stateKey="wps"
        csvFileName="wps-register"
        rowIdField="id"
        [columnDefs]="columns"
        [rows]="store.wps()"
        [total]="store.wps().length"
        [loading]="store.detailLoading()"
        [paginated]="false"
      >
        <app-empty-state gridEmpty icon="description" [title]="text.wpsEmpty" />
      </app-data-grid>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WpsList {
  protected readonly store = inject(WeldersStore);
  protected readonly text = MESSAGES.welders;
  protected readonly columns: ColDef<Wps>[] = [
    keyColumn<Wps>('wpsNo', 'WPS no.'),
    textColumn<Wps>('revision', 'Rev', { width: 70 }),
    labelColumn<Wps>('process', 'Process', WELD_PROCESS_LABELS, { width: 140 }),
    textColumn<Wps>('grades', 'Materials covered', {
      width: 260,
      valueFormatter: (p) =>
        ((p.value as Wps['grades']) ?? []).map((g) => MATERIAL_GRADE_LABELS[g]).join(', '),
    }),
    textColumn<Wps>('thicknessRange', 'Thickness', { width: 130 }),
    textColumn<Wps>('pqrNo', 'PQR', { width: 140 }),
    statusColumn<Wps>('approved', 'Status', APPROVAL, { width: 130 }),
    dateColumn<Wps>('updatedAt', 'Updated'),
  ];

  constructor() {
    this.store.loadWps();
  }
}
