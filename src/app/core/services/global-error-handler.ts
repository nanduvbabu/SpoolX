import { ErrorHandler, inject, Injectable } from '@angular/core';
import { MESSAGES } from '../constants/messages.constants';
import { NotificationService } from './notification.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly notifications = inject(NotificationService);

  handleError(error: unknown): void {
    // Kept on purpose: unexpected errors must reach the browser console.
    console.error(error);
    this.notifications.error(MESSAGES.common.genericError);
  }
}
