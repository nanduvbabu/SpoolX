import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MATERIAL_GRADE_LABELS, MESSAGES } from '@core/constants';
import { WeldLogEntry } from '@core/models';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { WeldingStore } from '../../welding.store';

export interface LogWeldDialogData {
  readonly joint: WeldLogEntry;
  readonly store: WeldingStore;
}

@Component({
  selector: 'app-log-weld-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    FieldErrorPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.logTitle(data.joint.spoolNo, data.joint.jointNo) }}</h2>
    <mat-dialog-content>
      <p class="hint">{{ grade }} · {{ data.joint.sizeInch }}"</p>
      <form class="dialog-form" id="log-weld-form" [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field>
          <mat-label>Welder</mat-label>
          <mat-select formControlName="welderCode">
            @for (welder of data.store.welders(); track welder.id) {
              <mat-option [value]="welder.code"
                >{{ welder.code }} · {{ welder.fullName }}</mat-option
              >
            }
          </mat-select>
          <mat-error>{{ form.controls.welderCode.errors | fieldError: 'Welder' }}</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>WPS</mat-label>
          <mat-select formControlName="wpsNo">
            @for (wps of data.store.wps(); track wps.id) {
              <mat-option [value]="wps.wpsNo">{{ wps.wpsNo }} rev {{ wps.revision }}</mat-option>
            }
          </mat-select>
          <mat-error>{{ form.controls.wpsNo.errors | fieldError: 'WPS' }}</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Weld date</mat-label>
          <input matInput formControlName="weldedAt" [matDatepicker]="picker" />
          <mat-datepicker-toggle matIconSuffix [for]="picker" />
          <mat-datepicker #picker />
          <mat-error>{{ form.controls.weldedAt.errors | fieldError: 'Weld date' }}</mat-error>
        </mat-form-field>
      </form>
      @if (rule(); as r) {
        @if (!r.allowed && r.reason) {
          <div class="alert" role="alert">
            <mat-icon>block</mat-icon><span>{{ r.reason }}</span>
          </div>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ common.cancel }}</button>
      <button
        mat-flat-button
        type="submit"
        form="log-weld-form"
        [disabled]="!rule().allowed || data.store.saving()"
      >
        {{ text.logWeld }}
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
export class LogWeldDialog {
  protected readonly data = inject<LogWeldDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<LogWeldDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.welding;
  protected readonly common = MESSAGES.common;
  protected readonly grade = MATERIAL_GRADE_LABELS[this.data.joint.material];
  protected readonly form = this.fb.group({
    welderCode: this.fb.control('', Validators.required),
    wpsNo: this.fb.control('', Validators.required),
    weldedAt: this.fb.control<Date | null>(new Date(), Validators.required),
  });
  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly rule = computed(() => {
    const v = this.value();
    return this.data.store.logRule(
      this.data.joint,
      v.welderCode ?? '',
      v.wpsNo ?? '',
      v.weldedAt ?? new Date(),
    );
  });

  protected submit(): void {
    if (this.form.invalid || !this.rule().allowed) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.data.store
      .logWeld(this.data.joint, {
        welderCode: v.welderCode,
        wpsNo: v.wpsNo,
        weldedAt: (v.weldedAt ?? new Date()).toISOString(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }
}
