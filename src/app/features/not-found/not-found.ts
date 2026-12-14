import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { APP_LINKS, MESSAGES } from '@core/constants';
import { EmptyState } from '@shared/components/empty-state/empty-state';

@Component({
  selector: 'app-not-found',
  imports: [EmptyState, MatButtonModule, RouterLink],
  template: `
    <div class="page">
      <div class="card">
        <app-empty-state icon="explore_off" [title]="text.title" [message]="text.message">
          <a mat-flat-button [routerLink]="links.home">{{ text.goHome }}</a>
        </app-empty-state>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {
  protected readonly text = MESSAGES.notFound;
  protected readonly links = APP_LINKS;
}
