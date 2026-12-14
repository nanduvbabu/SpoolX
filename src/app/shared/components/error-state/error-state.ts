import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MESSAGES } from '@core/constants';
import { EmptyState } from '../empty-state/empty-state';

@Component({
  selector: 'app-error-state',
  imports: [EmptyState, MatButtonModule],
  template: `
    <app-empty-state icon="error" [title]="title()" [message]="message()">
      <button mat-flat-button type="button" (click)="retry.emit()">{{ text.retry }}</button>
    </app-empty-state>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorState {
  readonly title = input<string>(MESSAGES.common.genericError);
  readonly message = input<string>();
  readonly retry = output();
  protected readonly text = MESSAGES.common;
}
