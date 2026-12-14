import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { APP_LINKS, RETURN_URL_PARAM } from '../constants/route-paths.constants';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(APP_LINKS.login, { queryParams: { [RETURN_URL_PARAM]: state.url } });
};

/** Keeps signed-in users away from the login page. */
export const guestGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated() ? router.createUrlTree(APP_LINKS.home) : true;
};
