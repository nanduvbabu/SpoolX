import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MESSAGES, TEXT_LIMITS } from '@core/constants';
import { Permission } from '@core/enums';
import { PermissionService } from '@core/services/permission.service';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { Observable } from 'rxjs';
import { SettingsStore } from '../admin.stores';
import { AdminTabs } from '../components/admin-tabs/admin-tabs';

const MAX_WARNING_DAYS = 180;

@Component({
  selector: 'app-settings-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    PageHeader,
    ErrorState,
    AdminTabs,
    FieldErrorPipe,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle" />
      <app-admin-tabs />
      @if (store.error(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="reload()" /></div>
      } @else if (!store.settings()) {
        <mat-progress-bar mode="indeterminate" />
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="page narrow">
          <section class="card form-section">
            <header>
              <h2>Organization</h2>
              <p>Shown on labels, packing lists and reports.</p>
            </header>
            <div class="form-fields">
              <mat-form-field>
                <mat-label>Company name</mat-label>
                <input matInput formControlName="companyName" />
                <mat-error>{{
                  form.controls.companyName.errors | fieldError: 'Company name'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Fabrication yard</mat-label>
                <input matInput formControlName="yardLocation" />
                <mat-error>{{
                  form.controls.yardLocation.errors | fieldError: 'Fabrication yard'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Time zone</mat-label>
                <input matInput formControlName="timezone" />
                <mat-error>{{ form.controls.timezone.errors | fieldError: 'Time zone' }}</mat-error>
              </mat-form-field>
            </div>
          </section>
          <section class="card form-section">
            <header>
              <h2>Quality thresholds</h2>
              <p>Used for dashboard alerts.</p>
            </header>
            <div class="form-fields">
              <mat-form-field>
                <mat-label>Weld reject alert</mat-label>
                <input matInput type="number" formControlName="weldingRejectThresholdPercent" />
                <span matTextSuffix>%</span>
                <mat-error>{{
                  form.controls.weldingRejectThresholdPercent.errors
                    | fieldError: 'Weld reject alert'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Welder expiry warning</mat-label>
                <input matInput type="number" formControlName="welderExpiryWarningDays" />
                <span matTextSuffix>days</span>
                <mat-error>{{
                  form.controls.welderExpiryWarningDays.errors | fieldError: 'Welder expiry warning'
                }}</mat-error>
              </mat-form-field>
            </div>
          </section>
          <div class="form-actions">
            <button mat-button type="button" [disabled]="!form.dirty" (click)="reset()">
              {{ common.cancel }}
            </button>
            <button mat-flat-button type="submit" [disabled]="store.saving() || !form.dirty">
              <mat-icon>save</mat-icon>{{ common.save }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage implements CanLeavePage {
  protected readonly store = inject(SettingsStore);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly canManage = inject(PermissionService).can(Permission.UserManage);

  protected readonly text = MESSAGES.admin;
  protected readonly common = MESSAGES.common;
  protected readonly form = this.fb.group({
    companyName: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText * 2),
    ]),
    yardLocation: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText * 2),
    ]),
    timezone: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText),
    ]),
    weldingRejectThresholdPercent: this.fb.control(5, [
      Validators.required,
      Validators.min(0),
      Validators.max(100),
    ]),
    welderExpiryWarningDays: this.fb.control(30, [
      Validators.required,
      Validators.min(1),
      Validators.max(MAX_WARNING_DAYS),
    ]),
  });

  constructor() {
    this.reload();
    effect(() => {
      const settings = this.store.settings();
      if (settings) {
        this.form.reset(settings);
        if (!this.canManage) {
          this.form.disable();
        }
      }
    });
  }

  canLeave(): boolean | Observable<boolean> {
    return this.form.dirty ? this.confirm.confirmDiscard() : true;
  }

  protected reload(): void {
    this.store.load(this.destroyRef);
  }

  protected reset(): void {
    const settings = this.store.settings();
    if (settings) this.form.reset(settings);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.store
      .save(this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }
}
