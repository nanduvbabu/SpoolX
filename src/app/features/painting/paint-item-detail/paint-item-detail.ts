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
import { RouterLink } from '@angular/router';
import {
  APP_LINKS,
  MESSAGES,
  PAINT_ITEM_TYPE_LABELS,
  PAINT_STAGE_CONFIG,
  PAINT_STEP_CONFIG,
  SURFACE_PREP_LABELS,
} from '@core/constants';
import { Breadcrumb, PaintCoat } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { formatDate } from '@core/utils/date.utils';
import { nextPaintStep } from '@core/utils/rules/paint.rules';
import { ErrorState } from '@shared/components/error-state/error-state';
import { Fact, FactList } from '@shared/components/fact-list/fact-list';
import { PageHeader } from '@shared/components/page-header/page-header';
import { StatCard } from '@shared/components/stat-card/stat-card';
import { StatusChip } from '@shared/components/status-chip/status-chip';
import { PaintStepTimeline } from '../components/paint-step-timeline/paint-step-timeline';
import { PaintItemsStore } from '../paint-items.store';

const text = MESSAGES.paint;

function coatText(coat: PaintCoat): string {
  return text.coatRange(coat.product, coat.dftMinMicrons, coat.dftMaxMicrons);
}

@Component({
  selector: 'app-paint-item-detail',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeader,
    StatusChip,
    StatCard,
    FactList,
    ErrorState,
    PaintStepTimeline,
  ],
  templateUrl: './paint-item-detail.html',
  styleUrl: './paint-item-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintItemDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(PaintItemsStore);
  private readonly permissions = inject(PermissionService);

  protected readonly text = text;
  protected readonly links = APP_LINKS;

  /** The loaded detail, once it belongs to the item in the address. */
  protected readonly detail = computed(() => {
    const detail = this.store.detail();
    return detail?.item.id === this.id() ? detail : null;
  });

  protected readonly stage = computed(() => {
    const d = this.detail();
    return d ? PAINT_STAGE_CONFIG[d.item.stage] : undefined;
  });

  protected readonly next = computed(() => {
    const d = this.detail();
    const step = d ? nextPaintStep(d.item.stage, d.system) : undefined;
    if (!d || !step) {
      return null;
    }
    const config = PAINT_STEP_CONFIG[step];
    return {
      label: d.item.reworkStep ? text.reworkOf(config.label) : config.label,
      icon: d.item.reworkStep ? 'build' : config.icon,
      rework: !!d.item.reworkStep,
      canRecord: this.permissions.can(config.permission),
      action: text.recordNext(config.label),
      query: { step, project: d.item.projectId, system: d.item.paintSystemId },
    };
  });

  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: text.itemsTitle, link: APP_LINKS.paintItems },
    { label: this.detail()?.item.markNo ?? '' },
  ]);

  protected readonly facts = computed<readonly Fact[]>(() => {
    const d = this.detail();
    if (!d) {
      return [];
    }
    const { item, project } = d;
    return [
      { label: text.project, value: project ? `${project.code} · ${project.name}` : '' },
      { label: 'Type', value: PAINT_ITEM_TYPE_LABELS[item.type] },
      { label: 'Received from', value: item.receivedFrom },
      { label: 'Delivery note', value: item.deliveryNoteNo },
      { label: 'Received', value: formatDate(item.receivedOn) },
      { label: 'Remarks', value: item.remarks },
    ];
  });

  protected readonly systemFacts = computed<readonly Fact[]>(() => {
    const system = this.detail()?.system;
    if (!system) {
      return [];
    }
    const coats = [system.primer, system.intermediate, system.final].filter(
      (c): c is PaintCoat => !!c,
    );
    const min = coats.reduce((sum, c) => sum + c.dftMinMicrons, 0);
    const max = coats.reduce((sum, c) => sum + c.dftMaxMicrons, 0);
    return [
      { label: text.surfacePrep, value: SURFACE_PREP_LABELS[system.surfacePrep] },
      {
        label: text.profile,
        value: text.microns(system.profileMinMicrons, system.profileMaxMicrons),
      },
      { label: text.primer, value: coatText(system.primer) },
      { label: text.intermediate, value: system.intermediate ? coatText(system.intermediate) : '' },
      { label: text.final, value: coatText(system.final) },
      { label: text.totalDftLabel, value: text.microns(min, max) },
      { label: text.colour, value: system.colour },
    ];
  });

  protected readonly size = computed(() => {
    const item = this.detail()?.item;
    if (!item) {
      return null;
    }
    return {
      pieces: `${item.quantity} pcs`,
      weight: `${item.weightKg.toLocaleString('en')} kg`,
      area: item.areaM2 === undefined ? '' : `${item.areaM2.toLocaleString('en')} m²`,
    };
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.loadDetail(id));
    });
  }
}
