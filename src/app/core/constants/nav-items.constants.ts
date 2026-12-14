import { Permission } from '../enums/permission.enum';
import { ROUTE_PATHS } from './route-paths.constants';

export interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly path: string;
  readonly permission: Permission;
}

export interface NavSection {
  readonly title: string;
  readonly items: readonly NavItem[];
}

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        icon: 'space_dashboard',
        path: ROUTE_PATHS.dashboard,
        permission: Permission.DashboardView,
      },
      {
        label: 'Projects',
        icon: 'folder_open',
        path: ROUTE_PATHS.projects,
        permission: Permission.ProjectView,
      },
    ],
  },
  {
    title: 'Production',
    items: [
      {
        label: 'Spools',
        icon: 'conversion_path',
        path: ROUTE_PATHS.spools,
        permission: Permission.SpoolView,
      },
      {
        label: 'Materials',
        icon: 'inventory_2',
        path: ROUTE_PATHS.materials,
        permission: Permission.MaterialView,
      },
      {
        label: 'Welding',
        icon: 'local_fire_department',
        path: ROUTE_PATHS.welding,
        permission: Permission.WeldingView,
      },
      {
        label: 'Surface',
        icon: 'format_paint',
        path: ROUTE_PATHS.surface,
        permission: Permission.SurfaceView,
      },
    ],
  },
  {
    title: 'Quality & delivery',
    items: [
      {
        label: 'Quality',
        icon: 'verified',
        path: ROUTE_PATHS.quality,
        permission: Permission.QualityView,
      },
      {
        label: 'Dispatch',
        icon: 'local_shipping',
        path: ROUTE_PATHS.dispatch,
        permission: Permission.DispatchView,
      },
      {
        label: 'Welders',
        icon: 'engineering',
        path: ROUTE_PATHS.welders,
        permission: Permission.WeldingView,
      },
    ],
  },
  {
    title: 'Insights',
    items: [
      {
        label: 'Reports',
        icon: 'bar_chart',
        path: ROUTE_PATHS.reports,
        permission: Permission.ReportView,
      },
      {
        label: 'Admin',
        icon: 'admin_panel_settings',
        path: ROUTE_PATHS.admin,
        permission: Permission.AdminView,
      },
    ],
  },
];
