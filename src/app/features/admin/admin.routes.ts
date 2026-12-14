import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { SettingsStore, UsersStore } from './admin.stores';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    providers: [UsersStore, SettingsStore],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.AdminView },
    children: [
      { path: '', pathMatch: 'full', redirectTo: ROUTE_PATHS.users },
      {
        path: ROUTE_PATHS.users,
        title: 'Users',
        loadComponent: () => import('./user-list/user-list').then((m) => m.UserList),
      },
      {
        path: ROUTE_PATHS.settings,
        title: 'Settings',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./settings-page/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
];
