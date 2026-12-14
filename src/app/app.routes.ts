import { Routes } from '@angular/router';
import { ROUTE_PATHS } from '@core/constants';
import { authGuard, guestGuard } from '@core/guards/auth.guard';

export const routes: Routes = [
  {
    path: ROUTE_PATHS.login,
    title: 'Sign in',
    canMatch: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: ROUTE_PATHS.dashboard },
      {
        path: ROUTE_PATHS.spools,
        loadChildren: () => import('./features/spools/spools.routes').then((m) => m.SPOOLS_ROUTES),
      },
      {
        path: ROUTE_PATHS.projects,
        loadChildren: () =>
          import('./features/projects/projects.routes').then((m) => m.PROJECTS_ROUTES),
      },
      {
        path: ROUTE_PATHS.materials,
        loadChildren: () =>
          import('./features/materials/materials.routes').then((m) => m.MATERIALS_ROUTES),
      },
      {
        path: ROUTE_PATHS.welders,
        loadChildren: () =>
          import('./features/welders/welders.routes').then((m) => m.WELDERS_ROUTES),
      },
      {
        path: ROUTE_PATHS.welding,
        loadChildren: () =>
          import('./features/welding/welding.routes').then((m) => m.WELDING_ROUTES),
      },
      {
        path: ROUTE_PATHS.quality,
        loadChildren: () =>
          import('./features/quality/quality.routes').then((m) => m.QUALITY_ROUTES),
      },
      {
        path: ROUTE_PATHS.surface,
        loadChildren: () =>
          import('./features/surface/surface.routes').then((m) => m.SURFACE_ROUTES),
      },
      {
        path: ROUTE_PATHS.dispatch,
        loadChildren: () =>
          import('./features/dispatch/dispatch.routes').then((m) => m.DISPATCH_ROUTES),
      },
      {
        path: ROUTE_PATHS.dashboard,
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: ROUTE_PATHS.reports,
        loadChildren: () =>
          import('./features/reports/reports.routes').then((m) => m.REPORTS_ROUTES),
      },
      {
        path: ROUTE_PATHS.admin,
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
      {
        path: '**',
        title: 'Not found',
        loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
