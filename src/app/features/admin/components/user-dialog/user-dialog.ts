import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MESSAGES, ROLE_LABELS } from '@core/constants';
import { UserRole } from '@core/enums';
import { UserAccount } from '@core/models';
import { UsersStore } from '../../admin.stores';

export interface UserDialogData {
  readonly user: UserAccount;
  readonly store: UsersStore;
}

@Component({
  selector: 'app-user-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.editUser(data.user.fullName) }}</h2>
    <mat-dialog-content>
      <p class="hint">{{ data.user.email }} · {{ data.user.jobTitle }}</p>
      <form class="dialog-form" id="user-form" [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field>
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            @for (role of roles; track role) {
              <mat-option [value]="role">{{ roleLabels[role] }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-slide-toggle formControlName="active">Active</mat-slide-toggle>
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
        form="user-form"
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
    .alert {
      margin-block-start: var(--space-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDialog {
  protected readonly data = inject<UserDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<UserDialog, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.admin;
  protected readonly common = MESSAGES.common;
  protected readonly roles = Object.values(UserRole);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly form = this.fb.group({
    role: this.fb.control(this.data.user.role),
    active: this.fb.control(this.data.user.active),
  });
  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly rule = computed(() =>
    this.data.store.updateRule(this.data.user, { active: this.value().active }),
  );

  protected submit(): void {
    if (!this.rule().allowed) {
      return;
    }
    this.data.store
      .update(this.data.user, this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.dialogRef.close(true), error: () => undefined });
  }
}
