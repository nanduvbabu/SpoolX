import { Routes } from '@angular/router';
import { ROUTE_DATA } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { SurfaceStore } from './surface.store';

export const SURFACE_ROUTES: Routes = [
  {
    path: '',
    title: 'Surface treatment',
    providers: [SurfaceStore],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.SurfaceView },
    loadComponent: () => import('./surface-list/surface-list').then((m) => m.SurfaceList),
  },
];
