import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  MESSAGES,
  SURFACE_STATUS_CONFIG,
  SURFACE_SYSTEM_LABELS,
  TEXT_LIMITS,
} from '@core/constants';
import { SurfaceStatus } from '@core/enums';
import { SurfaceRow } from '@core/models';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { SurfaceStore } from '../../surface.store';

export interface SurfaceDialogData {
  readonly row: SurfaceRow;
  readonly store: SurfaceStore;
}

const MAX_DFT_MICRONS = 2000;

@Component({
  selector: 'app-surface-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    FieldErrorPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.updateTitle(data.row.spoolNo) }}</h2>
    <mat-dialog-content>
      <p class="hint">
        {{ system }} · {{ data.row.areaM2 }} m² · spec {{ data.row.specifiedDftMicrons }} µm
      </p>
      <form class="dialog-form" id="surface-form" [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field>
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            @for (s of statuses; track s) {
              <mat-option [value]="s">{{ statusConfig[s].label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Measured DFT</mat-label>
          <input matInput type="number" formControlName="dftMicrons" />
          <span matTextSuffix>µm</span>
          <mat-error>{{ form.controls.dftMicrons.errors | fieldError: 'Measured DFT' }}</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Inspector</mat-label>
          <input matInput formControlName="inspector" />
        </mat-form-field>
      </form>
      @if (!rule().allowed && rule().reason; as reason) {
        <div class="alert warning" role="alert">
          <mat-icon>warning</mat-icon><span>{{ reason }}</span>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ common.cancel }}</button>
      <button
        mat-flat-button
        type="submit"
        form="surface-form"
        [disabled]="!rule().allowed || data.store.saving()"
      >
        {{ common.save }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .hint {
      margin: 0 0 var(--space-3);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurfaceDialog {
  protected readonly data = inject<SurfaceDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<SurfaceDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.surface;
  protected readonly common = MESSAGES.common;
  protected readonly statuses = Object.values(SurfaceStatus);
  protected readonly statusConfig = SURFACE_STATUS_CONFIG;
  protected readonly system = SURFACE_SYSTEM_LABELS[this.data.row.system];
  protected readonly form = this.fb.group({
    status: this.fb.control(
      this.data.row.status === SurfaceStatus.Queued
        ? SurfaceStatus.InProgress
        : SurfaceStatus.Completed,
    ),
    dftMicrons: this.fb.control<number | null>(this.data.row.dftMicrons ?? null, [
      Validators.min(0),
      Validators.max(MAX_DFT_MICRONS),
    ]),
    inspector: this.fb.control(
      this.data.row.inspector ?? '',
      Validators.maxLength(TEXT_LIMITS.shortText),
    ),
  });
  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly rule = computed(() => {
    const v = this.value();
    return this.data.store.updateRule(this.data.row, {
      status: v.status ?? SurfaceStatus.Queued,
      dftMicrons: v.dftMicrons ?? undefined,
    });
  });

  protected submit(): void {
    if (this.form.invalid || !this.rule().allowed) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.data.store
      .update(this.data.row, {
        status: v.status,
        dftMicrons: v.dftMicrons ?? undefined,
        inspector: v.inspector.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }
}
