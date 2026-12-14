import { provideNativeDateAdapter } from '@angular/material/core';
import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PARAMS, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { SpoolsStore } from './spools.store';

export const SPOOLS_ROUTES: Routes = [
  {
    path: '',
    providers: [SpoolsStore, provideNativeDateAdapter()],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.SpoolView },
    children: [
      {
        path: '',
        title: 'Spools',
        loadComponent: () => import('./spool-list/spool-list').then((m) => m.SpoolList),
      },
      {
        path: ROUTE_PATHS.create,
        title: 'New spool',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.SpoolCreate },
        loadComponent: () => import('./spool-form/spool-form').then((m) => m.SpoolForm),
      },
      {
        path: `:${ROUTE_PARAMS.id}`,
        title: 'Spool',
        loadComponent: () => import('./spool-detail/spool-detail').then((m) => m.SpoolDetail),
      },
      {
        path: `:${ROUTE_PARAMS.id}/${ROUTE_PATHS.edit}`,
        title: 'Edit spool',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.SpoolEdit },
        loadComponent: () => import('./spool-form/spool-form').then((m) => m.SpoolForm),
      },
    ],
  },
];
