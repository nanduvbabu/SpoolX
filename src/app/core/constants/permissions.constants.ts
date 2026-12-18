import { Permission } from '../enums/permission.enum';
import { UserRole } from '../enums/user-role.enum';

const ALL_PERMISSIONS = Object.values(Permission);

const VIEW_PRODUCTION: readonly Permission[] = [
  Permission.DashboardView,
  Permission.ProjectView,
  Permission.SpoolView,
  Permission.PaintView,
];

export const ROLE_PERMISSIONS: Readonly<Record<UserRole, readonly Permission[]>> = {
  [UserRole.Admin]: ALL_PERMISSIONS,
  [UserRole.Manager]: ALL_PERMISSIONS.filter(
    (p) => p !== Permission.AdminView && p !== Permission.UserManage,
  ),
  [UserRole.StoreKeeper]: [
    ...VIEW_PRODUCTION,
    Permission.PaintReceive,
    Permission.PaintDispatch,
    Permission.MaterialView,
    Permission.MaterialReceive,
    Permission.MaterialIssue,
  ],
  [UserRole.Foreman]: [
    ...VIEW_PRODUCTION,
    Permission.PaintReceive,
    Permission.PaintRecord,
    Permission.SpoolCreate,
    Permission.SpoolEdit,
    Permission.SpoolAdvance,
    Permission.MaterialView,
    Permission.MaterialIssue,
    Permission.WeldingView,
    Permission.WeldLog,
    Permission.SurfaceView,
    Permission.SurfaceUpdate,
  ],
  [UserRole.QcInspector]: [
    ...VIEW_PRODUCTION,
    Permission.PaintReceive,
    Permission.PaintRecord,
    Permission.PaintSystemManage,
    Permission.SpoolAdvance,
    Permission.MaterialView,
    Permission.MaterialInspect,
    Permission.WeldingView,
    Permission.WelderManage,
    Permission.QualityView,
    Permission.NdtRecord,
    Permission.NcrManage,
    Permission.SurfaceView,
    Permission.SurfaceUpdate,
    Permission.ReportView,
  ],
  [UserRole.Dispatch]: [
    ...VIEW_PRODUCTION,
    Permission.PaintDispatch,
    Permission.SpoolAdvance,
    Permission.DispatchView,
    Permission.ShipmentManage,
  ],
  [UserRole.DocumentController]: [
    ...VIEW_PRODUCTION,
    Permission.MaterialView,
    Permission.WeldingView,
    Permission.QualityView,
    Permission.DispatchView,
    Permission.ReportView,
  ],
  [UserRole.ThirdPartyInspector]: [
    ...VIEW_PRODUCTION,
    Permission.WeldingView,
    Permission.QualityView,
    Permission.NdtRecord,
  ],
  [UserRole.Client]: [
    Permission.DashboardView,
    Permission.ProjectView,
    Permission.SpoolView,
    Permission.PaintView,
    Permission.DispatchView,
    Permission.ReportView,
  ],
};

export const ROLE_LABELS: Readonly<Record<UserRole, string>> = {
  [UserRole.Admin]: 'Administrator',
  [UserRole.Manager]: 'Project manager',
  [UserRole.StoreKeeper]: 'Store keeper',
  [UserRole.Foreman]: 'Foreman',
  [UserRole.QcInspector]: 'QC inspector',
  [UserRole.Dispatch]: 'Dispatch',
  [UserRole.DocumentController]: 'Document controller',
  [UserRole.ThirdPartyInspector]: 'Third-party inspector',
  [UserRole.Client]: 'Client',
};
