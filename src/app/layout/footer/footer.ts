import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { APP_COMPANY, APP_VERSION, MESSAGES } from '@core/constants';
import { NotificationService } from '@core/services/notification.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  private readonly notifications = inject(NotificationService);
  protected readonly year = new Date().getFullYear();
  protected readonly company = APP_COMPANY;
  protected readonly version = APP_VERSION;
  protected readonly text = MESSAGES.footer;

  protected showUnavailable(): void {
    this.notifications.info(MESSAGES.common.notAvailableInDemo);
  }
}
