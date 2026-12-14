import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MATERIAL_UNIT_LABELS, MESSAGES, SPOOL_STATUS_CONFIG } from '@core/constants';
import { HeatNumber, Spool } from '@core/models';
import { remainingQuantity } from '@core/utils/rules/material.rules';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { MaterialsStore } from '../../materials.store';

export interface IssueDialogData {
  readonly heat: HeatNumber;
  readonly store: MaterialsStore;
}

@Component({
  selector: 'app-issue-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    FieldErrorPipe,
  ],
  templateUrl: './issue-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IssueDialog {
  protected readonly data = inject<IssueDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<IssueDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.materials;
  protected readonly common = MESSAGES.common;
  protected readonly statusConfig = SPOOL_STATUS_CONFIG;
  protected readonly unit = MATERIAL_UNIT_LABELS[this.data.heat.unit];
  protected readonly remaining = remainingQuantity(this.data.heat);
  protected readonly spools = signal<readonly Spool[] | null>(null);
  protected readonly loading = computed(() => this.spools() === null);
  protected readonly form = this.fb.group({
    spoolId: this.fb.control('', Validators.required),
    quantity: this.fb.control<number | null>(1, [
      Validators.required,
      Validators.min(1),
      Validators.max(this.remaining),
    ]),
  });

  constructor() {
    this.data.store
      .eligibleSpools(this.data.heat.id)
      .pipe(takeUntilDestroyed())
      .subscribe((spools) => this.spools.set(spools));
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { spoolId, quantity } = this.form.getRawValue();
    const spoolNo = this.spools()?.find((s) => s.id === spoolId)?.spoolNo ?? '';
    this.data.store
      .issue(this.data.heat, { spoolId, quantity: quantity ?? 0 }, spoolNo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }
}
