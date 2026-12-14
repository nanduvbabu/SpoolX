export const ROUTE_PATHS = {
  login: 'login',
  dashboard: 'dashboard',
  projects: 'projects',
  spools: 'spools',
  materials: 'materials',
  welding: 'welding',
  quality: 'quality',
  surface: 'surface',
  dispatch: 'dispatch',
  welders: 'welders',
  wps: 'wps',
  ndt: 'ndt',
  ncrs: 'ncrs',
  users: 'users',
  settings: 'settings',
  reports: 'reports',
  admin: 'admin',
  create: 'new',
  edit: 'edit',
  notFound: 'not-found',
} as const;

export const ROUTE_PARAMS = {
  id: 'id',
} as const;

const P = ROUTE_PATHS;

/** Router link builders, so features never assemble paths by hand. */
export const APP_LINKS = {
  login: ['/', P.login],
  home: ['/', P.dashboard],
  dashboard: ['/', P.dashboard],
  spools: ['/', P.spools],
  spoolCreate: ['/', P.spools, P.create],
  spoolDetail: (id: string) => ['/', P.spools, id],
  spoolEdit: (id: string) => ['/', P.spools, id, P.edit],
  projects: ['/', P.projects],
  projectCreate: ['/', P.projects, P.create],
  projectDetail: (id: string) => ['/', P.projects, id],
  projectEdit: (id: string) => ['/', P.projects, id, P.edit],
  materials: ['/', P.materials],
  materialReceive: ['/', P.materials, P.create],
  materialDetail: (id: string) => ['/', P.materials, id],
  welding: ['/', P.welding],
  welders: ['/', P.welders],
  wps: ['/', P.welders, P.wps],
  welderCreate: ['/', P.welders, P.create],
  welderDetail: (id: string) => ['/', P.welders, id],
  welderEdit: (id: string) => ['/', P.welders, id, P.edit],
  quality: ['/', P.quality],
  ndt: ['/', P.quality, P.ndt],
  ncrs: ['/', P.quality, P.ncrs],
  surface: ['/', P.surface],
  dispatch: ['/', P.dispatch],
  shipmentCreate: ['/', P.dispatch, P.create],
  shipmentDetail: (id: string) => ['/', P.dispatch, id],
  reports: ['/', P.reports],
  adminUsers: ['/', P.admin, P.users],
  adminSettings: ['/', P.admin, P.settings],
} as const;

/** Keys used in route `data`. */
export const ROUTE_DATA = {
  permission: 'permission',
  breadcrumb: 'breadcrumb',
} as const;

export const RETURN_URL_PARAM = 'returnUrl';
