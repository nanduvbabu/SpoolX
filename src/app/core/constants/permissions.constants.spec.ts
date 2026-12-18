import { describe, expect, it } from 'vitest';
import { Permission } from '../enums/permission.enum';
import { UserRole } from '../enums/user-role.enum';
import { NAV_SECTIONS } from './nav-items.constants';
import { ROLE_PERMISSIONS } from './permissions.constants';

/** Every action permission needs the view permission of the screen it lives on. */
const REQUIRES_VIEW: Readonly<Partial<Record<Permission, Permission>>> = {
  [Permission.ProjectManage]: Permission.ProjectView,
  [Permission.SpoolCreate]: Permission.SpoolView,
  [Permission.SpoolEdit]: Permission.SpoolView,
  [Permission.SpoolDelete]: Permission.SpoolView,
  [Permission.SpoolAdvance]: Permission.SpoolView,
  [Permission.MaterialReceive]: Permission.MaterialView,
  [Permission.MaterialIssue]: Permission.MaterialView,
  [Permission.MaterialInspect]: Permission.MaterialView,
  [Permission.WeldLog]: Permission.WeldingView,
  [Permission.WelderManage]: Permission.WeldingView,
  [Permission.NdtRecord]: Permission.QualityView,
  [Permission.NcrManage]: Permission.QualityView,
  [Permission.SurfaceUpdate]: Permission.SurfaceView,
  [Permission.ShipmentManage]: Permission.DispatchView,
  [Permission.PaintReceive]: Permission.PaintView,
  [Permission.PaintRecord]: Permission.PaintView,
  [Permission.PaintDispatch]: Permission.PaintView,
  [Permission.PaintSystemManage]: Permission.PaintView,
  [Permission.UserManage]: Permission.AdminView,
};

const roles = Object.values(UserRole);

describe('ROLE_PERMISSIONS', () => {
  it('lets every role open either home page, so a blocked route never redirects in a loop', () => {
    for (const role of roles) {
      expect(ROLE_PERMISSIONS[role], role).toContain(Permission.DashboardView);
      expect(ROLE_PERMISSIONS[role], role).toContain(Permission.PaintView);
    }
  });

  it('lets someone record each paint shop step besides the administrator', () => {
    for (const permission of [Permission.PaintRecord, Permission.PaintDispatch]) {
      const holders = roles.filter(
        (r) => r !== UserRole.Admin && ROLE_PERMISSIONS[r].includes(permission),
      );
      expect(holders.length, permission).toBeGreaterThan(0);
    }
  });

  it('never grants an action without the view of the screen that holds it', () => {
    for (const role of roles) {
      const granted = new Set(ROLE_PERMISSIONS[role]);
      for (const [action, view] of Object.entries(REQUIRES_VIEW)) {
        if (granted.has(action as Permission)) {
          expect(granted.has(view), `${role}: ${action} needs ${view}`).toBe(true);
        }
      }
    }
  });

  it('reserves administration for the administrator', () => {
    for (const role of roles.filter((r) => r !== UserRole.Admin)) {
      expect(ROLE_PERMISSIONS[role], role).not.toContain(Permission.AdminView);
      expect(ROLE_PERMISSIONS[role], role).not.toContain(Permission.UserManage);
    }
  });

  it('gives the client read-only access', () => {
    const client = ROLE_PERMISSIONS[UserRole.Client];
    const views = new Set(Object.values(REQUIRES_VIEW));
    views.add(Permission.DashboardView);
    views.add(Permission.ReportView);
    expect(client.every((p) => views.has(p))).toBe(true);
  });

  it('accepts material through QC only, not the store keeper who received it', () => {
    expect(ROLE_PERMISSIONS[UserRole.QcInspector]).toContain(Permission.MaterialInspect);
    expect(ROLE_PERMISSIONS[UserRole.StoreKeeper]).not.toContain(Permission.MaterialInspect);
    expect(ROLE_PERMISSIONS[UserRole.DocumentController]).not.toContain(Permission.MaterialInspect);
  });

  it('shows every navigation item to at least one role', () => {
    for (const item of NAV_SECTIONS.flatMap((s) => s.items)) {
      expect(
        roles.some((role) => ROLE_PERMISSIONS[role].includes(item.permission)),
        item.label,
      ).toBe(true);
    }
  });
});
