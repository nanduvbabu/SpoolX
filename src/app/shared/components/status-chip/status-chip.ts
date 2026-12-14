import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { StatusConfig } from '@core/models';

@Component({
  selector: 'app-status-chip',
  templateUrl: './status-chip.html',
  styleUrl: './status-chip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"status-chip status-" + config().colorToken',
    '[class.compact]': 'compact()',
  },
})
export class StatusChip {
  readonly config = input.required<StatusConfig>();
  readonly compact = input(false);
}
