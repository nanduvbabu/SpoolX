import { Routes } from '@angular/router';
import { ROUTE_DATA } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { ReportsStore } from './reports.store';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Reports',
    providers: [ReportsStore],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.ReportView },
    loadComponent: () => import('./report-page/report-page').then((m) => m.ReportPage),
  },
];
