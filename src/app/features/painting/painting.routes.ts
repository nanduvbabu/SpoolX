import { provideNativeDateAdapter } from '@angular/material/core';
import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PARAMS, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { PaintItemsStore } from './paint-items.store';
import { PaintOverviewStore } from './paint-overview.store';
import { PaintRecordStore } from './paint-record.store';
import { PaintSystemsStore } from './paint-systems.store';

export const PAINTING_ROUTES: Routes = [
  {
    path: '',
    providers: [
      PaintItemsStore,
      PaintOverviewStore,
      PaintRecordStore,
      PaintSystemsStore,
      provideNativeDateAdapter(),
    ],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.PaintView },
    children: [
      { path: '', pathMatch: 'full', redirectTo: ROUTE_PATHS.overview },
      {
        path: ROUTE_PATHS.overview,
        title: 'Paint shop',
        loadComponent: () => import('./paint-overview/paint-overview').then((m) => m.PaintOverview),
      },
      {
        path: ROUTE_PATHS.items,
        title: 'Paint items',
        loadComponent: () =>
          import('./paint-item-list/paint-item-list').then((m) => m.PaintItemList),
      },
      {
        path: `${ROUTE_PATHS.items}/:${ROUTE_PARAMS.id}`,
        title: 'Paint item',
        loadComponent: () =>
          import('./paint-item-detail/paint-item-detail').then((m) => m.PaintItemDetail),
      },
      {
        path: ROUTE_PATHS.receive,
        title: 'Receive delivery',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.PaintReceive },
        loadComponent: () => import('./paint-receive/paint-receive').then((m) => m.PaintReceive),
      },
      {
        path: ROUTE_PATHS.record,
        title: 'Record work',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./paint-record/paint-record').then((m) => m.PaintRecord),
      },
      {
        path: ROUTE_PATHS.systems,
        title: 'Paint systems',
        loadComponent: () =>
          import('./paint-system-list/paint-system-list').then((m) => m.PaintSystemList),
      },
    ],
  },
];
