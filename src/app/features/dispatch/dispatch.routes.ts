import { provideNativeDateAdapter } from '@angular/material/core';
import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PARAMS, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { DispatchStore } from './dispatch.store';

export const DISPATCH_ROUTES: Routes = [
  {
    path: '',
    providers: [DispatchStore, provideNativeDateAdapter()],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.DispatchView },
    children: [
      {
        path: '',
        title: 'Dispatch',
        loadComponent: () => import('./shipment-list/shipment-list').then((m) => m.ShipmentList),
      },
      {
        path: ROUTE_PATHS.create,
        title: 'New shipment',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.ShipmentManage },
        loadComponent: () => import('./shipment-form/shipment-form').then((m) => m.ShipmentForm),
      },
      {
        path: `:${ROUTE_PARAMS.id}`,
        title: 'Shipment',
        loadComponent: () =>
          import('./shipment-detail/shipment-detail').then((m) => m.ShipmentDetail),
      },
    ],
  },
];
