import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { MESSAGES } from '../constants/messages.constants';
import { APP_LINKS, ROUTE_DATA } from '../constants/route-paths.constants';
import { Permission } from '../enums/permission.enum';
import { NotificationService } from '../services/notification.service';
import { PermissionService } from '../services/permission.service';

/** Permissions required by a route and every route above it. */
export function routePermissions(route: ActivatedRouteSnapshot): readonly Permission[] {
  return route.pathFromRoot
    .map((r) => r.routeConfig?.data?.[ROUTE_DATA.permission] as Permission | undefined)
    .filter((p): p is Permission => p !== undefined);
}

/** The deepest active route below `root`. */
export function deepestRoute(root: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  let route = root;
  while (route.firstChild) {
    route = route.firstChild;
  }
  return route;
}

export const permissionGuard: CanActivateFn = (route) => {
  const permissions = inject(PermissionService);
  if (routePermissions(route).every((p) => permissions.can(p))) {
    return true;
  }
  inject(NotificationService).info(MESSAGES.common.noAccess);
  return inject(Router).createUrlTree(APP_LINKS.home);
};
