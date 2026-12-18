import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MESSAGES } from '@core/constants';
import { PaintCheck } from '@core/utils/rules/paint.rules';

/** QC checks with a pass or fail mark, in words as well as colour. */
@Component({
  selector: 'app-paint-check-list',
  templateUrl: './paint-check-list.html',
  styleUrl: './paint-check-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintCheckList {
  readonly checks = input.required<readonly PaintCheck[]>();
  protected readonly passLabel = MESSAGES.paint.pass;
  protected readonly failLabel = MESSAGES.paint.fail;
}
