import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import {
  APP_LINKS,
  APP_NAME,
  APP_TAGLINE,
  DEMO_ACCOUNT_HANDLES,
  DEMO_PASSWORD,
  demoEmail,
  MESSAGES,
  ROLE_LABELS,
} from '@core/constants';
import { UserRole } from '@core/enums';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { buildLoginForm } from './login.form';

interface DemoAccount {
  readonly role: UserRole;
  readonly label: string;
  readonly email: string;
}

const DEMO_ROLES: readonly UserRole[] = [
  UserRole.Admin,
  UserRole.Manager,
  UserRole.Foreman,
  UserRole.QcInspector,
  UserRole.StoreKeeper,
  UserRole.Client,
];

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FieldErrorPipe,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  /** Bound from the `returnUrl` query parameter. */
  readonly returnUrl = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = buildLoginForm(inject(NonNullableFormBuilder));
  protected readonly text = MESSAGES.auth;
  protected readonly appName = APP_NAME;
  protected readonly tagline = APP_TAGLINE;
  protected readonly year = new Date().getFullYear();
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly hidePassword = signal(true);
  protected readonly demoAccounts: readonly DemoAccount[] = DEMO_ROLES.map((role) => ({
    role,
    label: ROLE_LABELS[role],
    email: demoEmail(DEMO_ACCOUNT_HANDLES[role]),
  }));
  protected readonly highlights = [
    {
      icon: 'qr_code_scanner',
      text: 'Scan a spool label to see its stage, welds and inspections.',
    },
    { icon: 'timeline', text: 'Follow every spool from material issue to dispatch.' },
    { icon: 'verified', text: 'Catch NDT failures, expired welders and holds early.' },
  ] as const;

  protected useDemoAccount(account: DemoAccount): void {
    this.form.patchValue({ email: account.email, password: DEMO_PASSWORD });
    this.errorMessage.set(null);
  }

  protected forgotPassword(): void {
    this.notifications.info(MESSAGES.common.notAvailableInDemo);
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password, remember } = this.form.getRawValue();
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.auth
      .signIn({ email, password }, remember)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          this.notifications.success(
            this.text.welcome(user.fullName.split(' ')[0] ?? user.fullName),
          );
          this.router.navigateByUrl(this.safeReturnUrl());
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(toAppError(error).message);
        },
      });
  }

  /** Only allow in-app paths, never an external redirect. */
  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//')
      ? url
      : this.router.serializeUrl(this.router.createUrlTree(APP_LINKS.home));
  }
}
