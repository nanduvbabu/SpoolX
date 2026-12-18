import { Routes } from '@angular/router';
import { HOME_PATH, ROUTE_PATHS } from '@core/constants';
import { Department } from '@core/enums';
import { authGuard, guestGuard } from '@core/guards/auth.guard';
import { departmentGuard } from '@core/guards/department.guard';

const fabrication = [departmentGuard(Department.Fabrication)];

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
      { path: '', pathMatch: 'full', redirectTo: HOME_PATH },
      {
        path: ROUTE_PATHS.painting,
        canMatch: [departmentGuard(Department.Painting)],
        loadChildren: () =>
          import('./features/painting/painting.routes').then((m) => m.PAINTING_ROUTES),
      },
      {
        path: ROUTE_PATHS.spools,
        canMatch: fabrication,
        loadChildren: () => import('./features/spools/spools.routes').then((m) => m.SPOOLS_ROUTES),
      },
      {
        path: ROUTE_PATHS.projects,
        loadChildren: () =>
          import('./features/projects/projects.routes').then((m) => m.PROJECTS_ROUTES),
      },
      {
        path: ROUTE_PATHS.materials,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/materials/materials.routes').then((m) => m.MATERIALS_ROUTES),
      },
      {
        path: ROUTE_PATHS.welders,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/welders/welders.routes').then((m) => m.WELDERS_ROUTES),
      },
      {
        path: ROUTE_PATHS.welding,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/welding/welding.routes').then((m) => m.WELDING_ROUTES),
      },
      {
        path: ROUTE_PATHS.quality,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/quality/quality.routes').then((m) => m.QUALITY_ROUTES),
      },
      {
        path: ROUTE_PATHS.surface,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/surface/surface.routes').then((m) => m.SURFACE_ROUTES),
      },
      {
        path: ROUTE_PATHS.dispatch,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/dispatch/dispatch.routes').then((m) => m.DISPATCH_ROUTES),
      },
      {
        path: ROUTE_PATHS.dashboard,
        canMatch: fabrication,
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: ROUTE_PATHS.reports,
        canMatch: fabrication,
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
