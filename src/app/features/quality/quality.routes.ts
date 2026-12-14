import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { NcrStore, NdtStore } from './quality.stores';

export const QUALITY_ROUTES: Routes = [
  {
    path: '',
    providers: [NdtStore, NcrStore],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.QualityView },
    children: [
      { path: '', pathMatch: 'full', redirectTo: ROUTE_PATHS.ndt },
      {
        path: ROUTE_PATHS.ndt,
        title: 'NDT',
        loadComponent: () => import('./ndt-list/ndt-list').then((m) => m.NdtList),
      },
      {
        path: ROUTE_PATHS.ncrs,
        title: 'NCRs',
        loadComponent: () => import('./ncr-list/ncr-list').then((m) => m.NcrList),
      },
    ],
  },
];
