import { provideNativeDateAdapter } from '@angular/material/core';
import { Routes } from '@angular/router';
import { ROUTE_DATA, ROUTE_PARAMS, ROUTE_PATHS } from '@core/constants';
import { Permission } from '@core/enums';
import { permissionGuard } from '@core/guards/permission.guard';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { ProjectsStore } from './projects.store';

export const PROJECTS_ROUTES: Routes = [
  {
    path: '',
    providers: [ProjectsStore, provideNativeDateAdapter()],
    canActivate: [permissionGuard],
    data: { [ROUTE_DATA.permission]: Permission.ProjectView },
    children: [
      {
        path: '',
        title: 'Projects',
        loadComponent: () => import('./project-list/project-list').then((m) => m.ProjectList),
      },
      {
        path: ROUTE_PATHS.create,
        title: 'New project',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.ProjectManage },
        loadComponent: () => import('./project-form/project-form').then((m) => m.ProjectForm),
      },
      {
        path: `:${ROUTE_PARAMS.id}`,
        title: 'Project',
        loadComponent: () => import('./project-detail/project-detail').then((m) => m.ProjectDetail),
      },
      {
        path: `:${ROUTE_PARAMS.id}/${ROUTE_PATHS.edit}`,
        title: 'Edit project',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { [ROUTE_DATA.permission]: Permission.ProjectManage },
        loadComponent: () => import('./project-form/project-form').then((m) => m.ProjectForm),
      },
    ],
  },
];
