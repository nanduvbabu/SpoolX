import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES } from '@core/constants';
import {
  AppError,
  ListQuery,
  OrganizationSettings,
  Page,
  RuleResult,
  UpdateUserDto,
  UserAccount,
  UserFilter,
} from '@core/models';
import { UserRepository } from '@core/repositories/user.repository';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { canUpdateUser } from '@core/utils/rules/admin.rules';
import { finalize, Observable, tap } from 'rxjs';

@Injectable()
export class UsersStore extends ListStore<UserAccount, UserFilter> {
  private readonly repository = inject(UserRepository);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly savingState = signal(false);
  private readonly currentEmail = computed(() => this.auth.user()?.email);
  readonly saving = this.savingState.asReadonly();

  constructor() {
    super({ field: 'fullName', direction: 'asc' });
  }

  protected fetch(query: ListQuery<UserFilter>): Observable<Page<UserAccount>> {
    return this.repository.list(query);
  }

  updateRule(user: UserAccount, dto: UpdateUserDto): RuleResult {
    return canUpdateUser(user, dto, this.currentEmail());
  }

  update(user: UserAccount, dto: UpdateUserDto): Observable<UserAccount> {
    this.savingState.set(true);
    return this.repository.update(user.id, dto).pipe(
      tap({
        next: (u) => {
          this.notifications.success(MESSAGES.admin.userUpdated(u.fullName));
          this.load();
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}

@Injectable()
export class SettingsStore {
  private readonly repository = inject(UserRepository);
  private readonly notifications = inject(NotificationService);
  private readonly settingsState = signal<OrganizationSettings | null>(null);
  private readonly errorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);
  readonly settings = this.settingsState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly saving = this.savingState.asReadonly();

  load(destroyRef: Parameters<typeof takeUntilDestroyed>[0]): void {
    this.errorState.set(null);
    this.repository
      .getSettings()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (s) => this.settingsState.set(s),
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }

  save(settings: OrganizationSettings): Observable<OrganizationSettings> {
    this.savingState.set(true);
    return this.repository.saveSettings(settings).pipe(
      tap({
        next: (s) => {
          this.settingsState.set(s);
          this.notifications.success(MESSAGES.admin.settingsSaved);
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
