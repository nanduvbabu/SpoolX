import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MESSAGES, SURFACE_PREP_LABELS, SURFACE_PREP_ORDER } from '@core/constants';
import { PaintSystem } from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { PaintSystemsStore } from '../../paint-systems.store';
import { buildPaintSystemForm, toPaintSystemDto } from './paint-system.form';

export interface PaintSystemDialogData {
  readonly system?: PaintSystem;
  readonly store: PaintSystemsStore;
}

/** Adds a paint system, or edits the one passed in. */
@Component({
  selector: 'app-paint-system-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    FieldErrorPipe,
  ],
  templateUrl: './paint-system-dialog.html',
  styleUrl: './paint-system-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintSystemDialog {
  protected readonly data = inject<PaintSystemDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<PaintSystemDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = MESSAGES.paint;
  protected readonly common = MESSAGES.common;
  protected readonly preps = SURFACE_PREP_ORDER;
  protected readonly prepLabels = SURFACE_PREP_LABELS;
  protected readonly title = this.data.system
    ? this.text.editSystem(this.data.system.code)
    : this.text.addSystem;
  protected readonly form = buildPaintSystemForm(inject(NonNullableFormBuilder), this.data.system);
  protected readonly coats = [
    { key: 'primer', label: this.text.primer },
    { key: 'intermediate', label: this.text.intermediate },
    { key: 'final', label: this.text.final },
  ] as const;
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    this.form.controls.hasIntermediate.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((has) =>
        has ? this.form.controls.intermediate.enable() : this.form.controls.intermediate.disable(),
      );
  }

  protected submit(): void {
    if (this.form.invalid || this.data.store.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    this.data.store
      .save(toPaintSystemDto(this.form), this.data.system?.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }
}
