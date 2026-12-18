import { Department } from '../enums/department.enum';
import { Permission } from '../enums/permission.enum';
import { isDepartmentEnabled } from './departments.constants';
import { ROUTE_PATHS } from './route-paths.constants';

const P = ROUTE_PATHS;

export interface NavItem {
  readonly label: string;
  readonly icon: string;
  /** Path from the root, for example `painting/items`. */
  readonly path: string;
  readonly permission: Permission;
  /** Shown only while this department is enabled. Items without one are always shown. */
  readonly department?: Department;
}

export interface NavSection {
  readonly title: string;
  readonly items: readonly NavItem[];
}

const ALL_NAV_SECTIONS: readonly NavSection[] = [
  {
    title: 'Paint shop',
    items: [
      {
        label: 'Overview',
        icon: 'space_dashboard',
        path: `${P.painting}/${P.overview}`,
        permission: Permission.PaintView,
        department: Department.Painting,
      },
      {
        label: 'Items',
        icon: 'category',
        path: `${P.painting}/${P.items}`,
        permission: Permission.PaintView,
        department: Department.Painting,
      },
      {
        label: 'Record work',
        icon: 'edit_note',
        path: `${P.painting}/${P.record}`,
        permission: Permission.PaintView,
        department: Department.Painting,
      },
      {
        label: 'Paint systems',
        icon: 'format_paint',
        path: `${P.painting}/${P.systems}`,
        permission: Permission.PaintView,
        department: Department.Painting,
      },
    ],
  },
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        icon: 'space_dashboard',
        path: P.dashboard,
        permission: Permission.DashboardView,
        department: Department.Fabrication,
      },
    ],
  },
  {
    title: 'Production',
    items: [
      {
        label: 'Spools',
        icon: 'conversion_path',
        path: P.spools,
        permission: Permission.SpoolView,
        department: Department.Fabrication,
      },
      {
        label: 'Materials',
        icon: 'inventory_2',
        path: P.materials,
        permission: Permission.MaterialView,
        department: Department.Fabrication,
      },
      {
        label: 'Welding',
        icon: 'local_fire_department',
        path: P.welding,
        permission: Permission.WeldingView,
        department: Department.Fabrication,
      },
      {
        label: 'Surface',
        icon: 'format_paint',
        path: P.surface,
        permission: Permission.SurfaceView,
        department: Department.Fabrication,
      },
    ],
  },
  {
    title: 'Quality & delivery',
    items: [
      {
        label: 'Quality',
        icon: 'verified',
        path: P.quality,
        permission: Permission.QualityView,
        department: Department.Fabrication,
      },
      {
        label: 'Dispatch',
        icon: 'local_shipping',
        path: P.dispatch,
        permission: Permission.DispatchView,
        department: Department.Fabrication,
      },
      {
        label: 'Welders',
        icon: 'engineering',
        path: P.welders,
        permission: Permission.WeldingView,
        department: Department.Fabrication,
      },
    ],
  },
  {
    title: 'Insights',
    items: [
      {
        label: 'Reports',
        icon: 'bar_chart',
        path: P.reports,
        permission: Permission.ReportView,
        department: Department.Fabrication,
      },
    ],
  },
  {
    title: 'Setup',
    items: [
      {
        label: 'Projects',
        icon: 'folder_open',
        path: P.projects,
        permission: Permission.ProjectView,
      },
      {
        label: 'Admin',
        icon: 'admin_panel_settings',
        path: P.admin,
        permission: Permission.AdminView,
      },
    ],
  },
];

/** The menu for the enabled departments. Sections left empty are dropped. */
export const NAV_SECTIONS: readonly NavSection[] = ALL_NAV_SECTIONS.map((section) => ({
  ...section,
  items: section.items.filter((item) => !item.department || isDepartmentEnabled(item.department)),
})).filter((section) => section.items.length > 0);
