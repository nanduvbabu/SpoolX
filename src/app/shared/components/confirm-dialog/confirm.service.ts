import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { map, Observable } from 'rxjs';
import { MESSAGES } from '@core/constants';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(MatDialog);

  confirm(
    data: Partial<ConfirmDialogData> & Pick<ConfirmDialogData, 'title' | 'message'>,
  ): Observable<boolean> {
    const full: ConfirmDialogData = {
      confirmLabel: MESSAGES.common.save,
      cancelLabel: MESSAGES.common.cancel,
      ...data,
    };
    return this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: full,
        width: '440px',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .pipe(map((result) => result === true));
  }

  confirmDiscard(): Observable<boolean> {
    return this.confirm({
      title: MESSAGES.common.discard,
      message: MESSAGES.common.unsavedChanges,
      confirmLabel: MESSAGES.common.discard,
      cancelLabel: MESSAGES.common.keepEditing,
      destructive: true,
    });
  }
}
