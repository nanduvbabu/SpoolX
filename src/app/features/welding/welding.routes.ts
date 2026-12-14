import { provideNativeDateAdapter } from '@angular/material/core';
import { Routes } from '@angular/router';
import { ROUTE_DATA } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { WeldingStore } from './welding.store';

export const WELDING_ROUTES: Routes = [
  {
    path: '',
    title: 'Welding',
    providers: [WeldingStore, provideNativeDateAdapter()],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.WeldingView },
    loadComponent: () => import('./weld-list/weld-list').then((m) => m.WeldList),
  },
];
