import { Routes } from '@angular/router';
import { ROUTE_DATA } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { DashboardStore } from './dashboard.store';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    title: 'Dashboard',
    providers: [DashboardStore],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.DashboardView },
    loadComponent: () => import('./dashboard-page/dashboard-page').then((m) => m.DashboardPage),
  },
];
