import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MESSAGES, TEXT_LIMITS } from '@core/constants';
import { NcrRow } from '@core/models';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { NcrStore } from '../../quality.stores';

export interface CloseNcrDialogData {
  readonly row: NcrRow;
  readonly store: NcrStore;
}

@Component({
  selector: 'app-close-ncr-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    FieldErrorPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.closeNcr }} {{ data.row.ncrNo }}</h2>
    <mat-dialog-content>
      <p class="hint">
        <strong>{{ data.row.spoolNo }}</strong> · {{ data.row.title }}
      </p>
      <p class="hint">{{ data.row.description }}</p>
      <form class="dialog-form" id="close-ncr-form" [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field>
          <mat-label>{{ text.correctiveAction }}</mat-label>
          <textarea matInput formControlName="action" rows="3"></textarea>
          <mat-error>{{ action.errors | fieldError: text.correctiveAction }}</mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ common.cancel }}</button>
      <button mat-flat-button type="submit" form="close-ncr-form" [disabled]="data.store.saving()">
        {{ text.closeNcr }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .hint {
      margin: 0 0 var(--space-2);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloseNcrDialog {
  protected readonly data = inject<CloseNcrDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<CloseNcrDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = MESSAGES.quality;
  protected readonly common = MESSAGES.common;
  protected readonly form = inject(NonNullableFormBuilder).group({
    action: ['', [Validators.required, Validators.maxLength(TEXT_LIMITS.longText)]],
  });
  protected readonly action = this.form.controls.action;

  protected submit(): void {
    if (this.action.invalid) {
      this.action.markAsTouched();
      return;
    }
    this.data.store
      .close(this.data.row, this.action.value.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }
}
