import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MESSAGES } from '@core/constants';

export interface Fact {
  readonly label: string;
  readonly value: string | number | null | undefined;
}

/** Label and value pairs in a responsive grid. */
@Component({
  selector: 'app-fact-list',
  template: `
    <dl>
      @for (fact of facts(); track fact.label) {
        <div class="fact">
          <dt>{{ fact.label }}</dt>
          <dd>
            {{
              fact.value === null || fact.value === undefined || fact.value === ''
                ? empty
                : fact.value
            }}
          </dd>
        </div>
      }
    </dl>
  `,
  styles: `
    dl {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: var(--space-5) var(--space-6);
      margin: 0;
    }
    dt {
      margin-block-end: var(--space-1);
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    dd {
      margin: 0;
      font: var(--mat-sys-body-large);
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FactList {
  readonly facts = input.required<readonly Fact[]>();
  protected readonly empty = MESSAGES.common.noValue;
}
