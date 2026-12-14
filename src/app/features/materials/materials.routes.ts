import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PARAMS, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { MaterialsStore } from './materials.store';

export const MATERIALS_ROUTES: Routes = [
  {
    path: '',
    providers: [MaterialsStore],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.MaterialView },
    children: [
      {
        path: '',
        title: 'Materials',
        loadComponent: () => import('./material-list/material-list').then((m) => m.MaterialList),
      },
      {
        path: ROUTE_PATHS.create,
        title: 'Receive material',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.MaterialReceive },
        loadComponent: () =>
          import('./material-receive/material-receive').then((m) => m.MaterialReceive),
      },
      {
        path: `:${ROUTE_PARAMS.id}`,
        title: 'Heat number',
        loadComponent: () =>
          import('./material-detail/material-detail').then((m) => m.MaterialDetail),
      },
    ],
  },
];
