import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MESSAGES, NCR_SEVERITY_CONFIG, TEXT_LIMITS } from '@core/constants';
import { NcrSeverity } from '@core/enums';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { NcrStore } from '../../quality.stores';

const SUGGESTION_LIMIT = 30;

@Component({
  selector: 'app-ncr-dialog',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FieldErrorPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.raiseNcr }}</h2>
    <mat-dialog-content>
      <form class="dialog-form" id="ncr-form" [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field>
          <mat-label>Spool no.</mat-label>
          <input matInput formControlName="spoolNo" [matAutocomplete]="auto" autocomplete="off" />
          <mat-autocomplete #auto="matAutocomplete">
            @for (spool of suggestions(); track spool.id) {
              <mat-option [value]="spool.spoolNo">{{ spool.spoolNo }}</mat-option>
            }
          </mat-autocomplete>
          <mat-error>{{ form.controls.spoolNo.errors | fieldError: 'Spool no.' }}</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Title</mat-label>
          <input matInput formControlName="title" />
          <mat-error>{{ form.controls.title.errors | fieldError: 'Title' }}</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
          <mat-error>{{ form.controls.description.errors | fieldError: 'Description' }}</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Severity</mat-label>
          <mat-select formControlName="severity">
            @for (s of severities; track s) {
              <mat-option [value]="s">{{ severityConfig[s].label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ common.cancel }}</button>
      <button mat-flat-button type="submit" form="ncr-form" [disabled]="store.saving()">
        {{ text.raiseNcr }}
      </button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NcrDialog {
  protected readonly store = inject<NcrStore>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<NcrDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.quality;
  protected readonly common = MESSAGES.common;
  protected readonly severities = Object.values(NcrSeverity);
  protected readonly severityConfig = NCR_SEVERITY_CONFIG;
  protected readonly form = this.fb.group({
    spoolNo: this.fb.control('', [
      Validators.required,
      (c) => (!c.value || this.spoolId(String(c.value)) ? null : { unknownSpool: true }),
    ]),
    title: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText * 2),
    ]),
    description: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.longText),
    ]),
    severity: this.fb.control(NcrSeverity.Minor),
  });
  private readonly spoolText = toSignal(this.form.controls.spoolNo.valueChanges, {
    initialValue: '',
  });
  protected readonly suggestions = computed(() => {
    const q = this.spoolText().trim().toUpperCase();
    return this.store
      .spools()
      .filter((s) => s.spoolNo.includes(q))
      .slice(0, SUGGESTION_LIMIT);
  });

  constructor() {
    this.store.loadSpools();
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.store
      .create({
        spoolId: this.spoolId(v.spoolNo) ?? '',
        title: v.title.trim(),
        description: v.description.trim(),
        severity: v.severity,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }

  private spoolId(spoolNo: string): string | undefined {
    return this.store.spools().find((s) => s.spoolNo === spoolNo.trim().toUpperCase())?.id;
  }
}
