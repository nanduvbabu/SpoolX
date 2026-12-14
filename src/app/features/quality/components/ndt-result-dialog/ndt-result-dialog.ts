import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MESSAGES, NDT_METHOD_LABELS, NDT_RESULT_CONFIG, TEXT_LIMITS } from '@core/constants';
import { NdtResult } from '@core/enums';
import { NdtRow } from '@core/models';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { NdtStore } from '../../quality.stores';

export interface NdtResultDialogData {
  readonly row: NdtRow;
  readonly store: NdtStore;
}

@Component({
  selector: 'app-ndt-result-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    FieldErrorPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.recordTitle(data.row.reportNo) }}</h2>
    <mat-dialog-content>
      <p class="hint">{{ data.row.spoolNo }} / {{ data.row.jointNo }} · {{ method }}</p>
      <form class="dialog-form" id="ndt-form" [formGroup]="form" (ngSubmit)="submit()">
        <mat-button-toggle-group formControlName="result" class="result" aria-label="Result">
          <mat-button-toggle [value]="results.Accepted"
            ><mat-icon>check_circle</mat-icon>
            {{ config[results.Accepted].label }}</mat-button-toggle
          >
          <mat-button-toggle [value]="results.Rejected"
            ><mat-icon>cancel</mat-icon> {{ config[results.Rejected].label }}</mat-button-toggle
          >
        </mat-button-toggle-group>
        <mat-form-field>
          <mat-label>Inspector</mat-label>
          <input matInput formControlName="inspector" />
          <mat-error>{{ form.controls.inspector.errors | fieldError: 'Inspector' }}</mat-error>
        </mat-form-field>
        @if (result() === results.Rejected) {
          <mat-form-field>
            <mat-label>Defect</mat-label>
            <input
              matInput
              formControlName="defect"
              placeholder="Porosity, lack of fusion, slag inclusion"
            />
            <mat-hint>A rejected joint goes to repair and gets a new NDT request.</mat-hint>
          </mat-form-field>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ common.cancel }}</button>
      <button mat-flat-button type="submit" form="ndt-form" [disabled]="data.store.saving()">
        {{ text.recordResult }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .hint {
      margin: 0 0 var(--space-3);
      color: var(--mat-sys-on-surface-variant);
    }
    .result {
      margin-block-end: var(--space-4);
      align-self: flex-start;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NdtResultDialog {
  protected readonly data = inject<NdtResultDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<NdtResultDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.quality;
  protected readonly common = MESSAGES.common;
  protected readonly results = NdtResult;
  protected readonly config = NDT_RESULT_CONFIG;
  protected readonly method = NDT_METHOD_LABELS[this.data.row.method];
  protected readonly form = this.fb.group({
    result: this.fb.control<NdtResult.Accepted | NdtResult.Rejected>(NdtResult.Accepted),
    inspector: this.fb.control(this.data.row.inspector, [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText),
    ]),
    defect: this.fb.control('', Validators.maxLength(TEXT_LIMITS.shortText)),
  });
  protected readonly result = toSignal(this.form.controls.result.valueChanges, {
    initialValue: this.form.controls.result.value,
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.data.store
      .record(this.data.row, {
        result: v.result,
        inspector: v.inspector.trim(),
        defect: v.result === NdtResult.Rejected ? v.defect.trim() || undefined : undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }
}
