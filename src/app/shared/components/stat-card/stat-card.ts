import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ColorToken } from '@core/models';

@Component({
  selector: 'app-stat-card',
  template: `
    <div class="icon" aria-hidden="true">
      <span class="material-symbols-outlined">{{ icon() }}</span>
    </div>
    <div class="text">
      <span class="label">{{ label() }}</span>
      <span class="value">{{ value() }}</span>
      @if (hint()) {
        <span class="hint">{{ hint() }}</span>
      }
    </div>
  `,
  styleUrl: './stat-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"tone-" + tone()' },
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input('insights');
  readonly hint = input<string>();
  readonly tone = input<ColorToken>('info');
}
