import { provideNativeDateAdapter } from '@angular/material/core';
import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PARAMS, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { WeldersStore } from './welders.store';

export const WELDERS_ROUTES: Routes = [
  {
    path: '',
    providers: [WeldersStore, provideNativeDateAdapter()],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.WeldingView },
    children: [
      {
        path: '',
        title: 'Welders',
        loadComponent: () => import('./welder-list/welder-list').then((m) => m.WelderList),
      },
      {
        path: ROUTE_PATHS.wps,
        title: 'WPS register',
        loadComponent: () => import('./wps-list/wps-list').then((m) => m.WpsList),
      },
      {
        path: ROUTE_PATHS.create,
        title: 'New welder',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.WelderManage },
        loadComponent: () => import('./welder-form/welder-form').then((m) => m.WelderForm),
      },
      {
        path: `:${ROUTE_PARAMS.id}`,
        title: 'Welder',
        loadComponent: () => import('./welder-detail/welder-detail').then((m) => m.WelderDetail),
      },
      {
        path: `:${ROUTE_PARAMS.id}/${ROUTE_PATHS.edit}`,
        title: 'Edit welder',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.WelderManage },
        loadComponent: () => import('./welder-form/welder-form').then((m) => m.WelderForm),
      },
    ],
  },
];
