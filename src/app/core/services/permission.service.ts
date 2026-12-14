import { computed, inject, Injectable } from '@angular/core';
import { ROLE_PERMISSIONS } from '../constants/permissions.constants';
import { Permission } from '../enums/permission.enum';
import { AuthService } from './auth.service';

/** The only place that answers "may the current user do this?". UI checks are convenience only. */
@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);

  private readonly granted = computed(() => {
    const role = this.auth.role();
    return new Set<Permission>(role ? ROLE_PERMISSIONS[role] : []);
  });

  can(permission: Permission): boolean {
    return this.granted().has(permission);
  }
}
