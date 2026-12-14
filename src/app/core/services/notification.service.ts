import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

const DURATION_MS = { info: 3500, error: 6000 } as const;

/** All snackbars go through here, never MatSnackBar directly from features. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.snackBar.open(message, undefined, {
      duration: DURATION_MS.info,
      panelClass: 'snack-success',
    });
  }

  info(message: string): void {
    this.snackBar.open(message, undefined, { duration: DURATION_MS.info });
  }

  error(message: string): void {
    this.snackBar.open(message, 'OK', { duration: DURATION_MS.error, panelClass: 'snack-error' });
  }
}
