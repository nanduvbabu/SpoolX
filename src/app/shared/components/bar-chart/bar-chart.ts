import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ColorToken } from '@core/models';
import { ThemeService } from '@core/services/theme.service';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

export interface BarDatum {
  readonly label: string;
  readonly value: number;
  readonly tone: ColorToken;
}

/** Horizontal or vertical bar chart using the shared status colors. */
@Component({
  selector: 'app-bar-chart',
  imports: [BaseChartDirective],
  template: `
    <div class="frame" [style.height.px]="height()">
      <canvas
        baseChart
        type="bar"
        [data]="data()"
        [options]="options()"
        [attr.aria-label]="ariaLabel()"
        role="img"
      ></canvas>
    </div>
  `,
  styles: `
    .frame {
      position: relative;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChart {
  readonly items = input.required<readonly BarDatum[]>();
  readonly horizontal = input(false);
  readonly height = input(280);
  readonly ariaLabel = input('Bar chart');
  readonly valueSuffix = input('');

  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);
  /** Bumped when the theme changes so colors are read again from CSS variables. */
  private readonly paletteVersion = signal(0);

  constructor() {
    effect(() => {
      this.theme.isDark();
      queueMicrotask(() => this.paletteVersion.update((v) => v + 1));
    });
  }

  protected readonly data = computed<ChartConfiguration<'bar'>['data']>(() => {
    this.paletteVersion();
    const items = this.items();
    return {
      labels: items.map((i) => i.label),
      datasets: [
        {
          data: items.map((i) => i.value),
          backgroundColor: items.map((i) => this.css(`--status-${i.tone}-fg`)),
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    };
  });

  protected readonly options = computed<ChartConfiguration<'bar'>['options']>(() => {
    this.paletteVersion();
    const text = this.css('--mat-sys-on-surface-variant');
    const grid = this.css('--mat-sys-outline-variant');
    const suffix = this.valueSuffix();
    return {
      indexAxis: this.horizontal() ? 'y' : 'x',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.formattedValue}${suffix}` } },
      },
      scales: {
        x: {
          ticks: { color: text, font: { family: 'Inter Variable' } },
          grid: { color: this.horizontal() ? grid : 'transparent' },
        },
        y: {
          ticks: { color: text, font: { family: 'Inter Variable' } },
          grid: { color: this.horizontal() ? 'transparent' : grid },
          beginAtZero: true,
        },
      },
    };
  });

  /** Resolves a CSS variable (including light-dark() values) to a concrete color. */
  private css(name: string): string {
    const probe = this.document.createElement('span');
    probe.style.color = `var(${name})`;
    this.document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color || '#888';
  }
}
