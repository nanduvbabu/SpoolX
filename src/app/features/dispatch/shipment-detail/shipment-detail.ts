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
import { Router } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import {
  APP_LINKS,
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  SHIPMENT_STATUS_CONFIG,
  SPOOL_STATUS_CONFIG,
} from '@core/constants';
import { Permission, ShipmentStatus } from '@core/enums';
import { Breadcrumb, Spool } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { formatDate } from '@core/utils/date.utils';
import {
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
import { DispatchStore } from '../dispatch.store';

const ADVANCE_LABELS: Partial<Record<ShipmentStatus, string>> = {
  [ShipmentStatus.Loaded]: MESSAGES.dispatch.markLoaded,
  [ShipmentStatus.Dispatched]: MESSAGES.dispatch.markDispatched,
  [ShipmentStatus.Delivered]: MESSAGES.dispatch.markDelivered,
};

@Component({
  selector: 'app-shipment-detail',
  imports: [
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
            (retry)="store.loadShipment(id())"
          />
        </div>
      } @else if (shipment(); as s) {
        <app-page-header
          [title]="'Shipment ' + s.shipmentNo"
          [subtitle]="s.destination"
          [breadcrumbs]="breadcrumbs()"
        >
          <app-status-chip headerBadge [config]="statusConfig[s.status]" />
          <button mat-stroked-button type="button" (click)="print()">
            <mat-icon>print</mat-icon>{{ text.packingList }}
          </button>
          @if (canManage() && advanceLabel(); as label) {
            <button
              mat-flat-button
              type="button"
              [disabled]="!store.advanceRule().allowed || store.saving()"
              (click)="store.advance()"
            >
              <mat-icon>arrow_forward</mat-icon>{{ label }}
            </button>
          }
        </app-page-header>
        @if (store.saving()) {
          <mat-progress-bar mode="indeterminate" />
        }
        <div class="stat-grid">
          <app-stat-card label="Spools" [value]="s.spoolCount" icon="conversion_path" tone="info" />
          <app-stat-card
            [label]="text.totalWeight"
            [value]="s.totalWeightKg + ' kg'"
            icon="scale"
            tone="neutral"
          />
          <app-stat-card
            label="Planned"
            [value]="planned()"
            icon="event"
            [tone]="statusConfig[s.status].colorToken"
          />
        </div>
        <div class="card">
          <h2 class="section-title">Delivery details</h2>
          <app-fact-list [facts]="facts()" />
        </div>
        <div>
          <h2 class="section-title">{{ text.packingList }}</h2>
          <app-data-grid
            stateKey="shipment-spools"
            [csvFileName]="s.shipmentNo + '-packing-list'"
            rowIdField="id"
            [columnDefs]="columns"
            [rows]="store.spools()"
            [total]="store.spools().length"
            [loading]="store.detailLoading()"
            [paginated]="false"
            [height]="420"
            (rowClicked)="openSpool($event)"
          >
            <app-empty-state gridEmpty icon="inventory_2" [title]="text.noPackedSpools" />
          </app-data-grid>
        </div>
      } @else {
        <mat-progress-bar mode="indeterminate" />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipmentDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(DispatchStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.dispatch;
  protected readonly statusConfig = SHIPMENT_STATUS_CONFIG;
  protected readonly shipment = this.store.selected;
  protected readonly canManage = computed(() => this.permissions.can(Permission.ShipmentManage));
  protected readonly advanceLabel = computed(() => {
    const next = this.store.nextStatus();
    return next ? ADVANCE_LABELS[next] : undefined;
  });
  protected readonly planned = computed(() => formatDate(this.shipment()?.plannedDate));
  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: this.text.title, link: APP_LINKS.dispatch },
    { label: this.shipment()?.shipmentNo ?? '' },
  ]);
  protected readonly facts = computed<readonly Fact[]>(() => {
    const s = this.shipment();
    const p = this.store.selectedProject();
    return s
      ? [
          { label: 'Project', value: p ? `${p.code} · ${p.name}` : '' },
          { label: 'Client', value: p?.client ?? '' },
          { label: 'Destination', value: s.destination },
          { label: 'Vehicle', value: s.vehicleNo },
          { label: 'Driver', value: s.driverName },
          { label: 'Dispatched', value: formatDate(s.dispatchedAt) },
          { label: 'Delivered', value: formatDate(s.deliveredAt) },
        ]
      : [];
  });
  protected readonly columns: ColDef<Spool>[] = [
    keyColumn<Spool>('spoolNo', 'Spool no.'),
    textColumn<Spool>('lineNo', 'Line no.', { width: 190 }),
    statusColumn<Spool>('status', 'Status', SPOOL_STATUS_CONFIG, { width: 170 }),
    numberColumn<Spool>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    labelColumn<Spool>('material', 'Material', MATERIAL_GRADE_LABELS, { width: 190 }),
    numberColumn<Spool>('weightKg', 'Weight', { suffix: ' kg' }),
  ];

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadShipment(id));
    });
  }

  protected print(): void {
    window.print();
  }

  protected openSpool(spool: Spool): void {
    this.router.navigate(APP_LINKS.spoolDetail(spool.id));
  }
}
