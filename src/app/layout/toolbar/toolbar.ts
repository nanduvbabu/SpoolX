import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import {
  APP_LINKS,
  isDepartmentEnabled,
  MESSAGES,
  ROLE_LABELS,
  SEARCH_LINK,
} from '@core/constants';
import { Department, UserRole } from '@core/enums';
import { deepestRoute, routePermissions } from '@core/guards/permission.guard';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { PermissionService } from '@core/services/permission.service';
import { ThemeService } from '@core/services/theme.service';

@Component({
  selector: 'app-toolbar',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
  ],
  templateUrl: './toolbar.html',
  styleUrl: './toolbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Toolbar {
  readonly menuToggled = output();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly permissions = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly theme = inject(ThemeService);

  protected readonly text = MESSAGES.shell;
  protected readonly searchLabel = isDepartmentEnabled(Department.Fabrication)
    ? MESSAGES.shell.search
    : MESSAGES.shell.searchPaint;
  protected readonly authText = MESSAGES.auth;
  protected readonly roles = Object.values(UserRole);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly search = inject(NonNullableFormBuilder).control('');

  protected readonly user = this.auth.user;
  protected readonly roleLabel = computed(() => {
    const role = this.auth.role();
    return role ? ROLE_LABELS[role] : '';
  });
  protected readonly initials = computed(() =>
    (this.user()?.fullName ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
  );

  protected submitSearch(event: Event): void {
    event.preventDefault();
    const term = this.search.value.trim();
    this.router.navigate(SEARCH_LINK, { queryParams: { q: term || null } });
  }

  protected switchRole(role: UserRole): void {
    this.auth.switchRole(role);
    this.notifications.info(`${this.text.viewAs}: ${ROLE_LABELS[role]}`);
    // Leave a page the new role may not see, as the route guard would on navigation.
    const current = deepestRoute(this.router.routerState.snapshot.root);
    if (!routePermissions(current).every((p) => this.permissions.can(p))) {
      this.router.navigate(APP_LINKS.home);
    }
  }

  protected signOut(): void {
    this.auth
      .signOut()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.notifications.info(this.authText.signedOut);
        this.router.navigate(APP_LINKS.login);
      });
  }
}
