import { Injectable } from '@angular/core';
import { MESSAGES } from '../../constants/messages.constants';
import { NcrStatus } from '../../enums/quality.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { SurfaceStatus, SurfaceSystem } from '../../enums/surface.enums';
import { MaterialGrade } from '../../enums/material-grade.enum';
import { MOCK_PROJECTS } from '../../mock-data/projects.mock';
import {
  MOCK_HEATS,
  MOCK_MATERIAL_ISSUES,
  MOCK_NCRS,
  MOCK_NDT,
  MOCK_SHIPMENTS,
  MOCK_SURFACE,
  MOCK_WELDERS,
  MOCK_WPS,
} from '../../mock-data/operations.mock';
import {
  MOCK_PAINT_ITEMS,
  MOCK_PAINT_RECORDS,
  MOCK_PAINT_SYSTEMS,
} from '../../mock-data/paint.mock';
import { MOCK_ORG_ID } from '../../mock-data/seed-random';
import { MOCK_SPOOL_HISTORY, MOCK_SPOOLS, MOCK_WELD_JOINTS } from '../../mock-data/spools.mock';
import { MOCK_USERS } from '../../mock-data/users.mock';
import { OrganizationSettings, UserAccount } from '../../models/admin.model';
import { AppError, AppErrorCode, RuleResult } from '../../models/common.model';
import { HeatNumber, MaterialIssue } from '../../models/material.model';
import { PaintItem, PaintStepRecord, PaintSystem } from '../../models/paint.model';
import { Project } from '../../models/project.model';
import { Ncr, NdtRecord } from '../../models/quality.model';
import { Shipment } from '../../models/shipment.model';
import { Spool, SpoolHistoryEntry } from '../../models/spool.model';
import { SurfaceRecord } from '../../models/surface.model';
import { WeldJoint } from '../../models/weld-joint.model';
import { WeldJointStatus, WeldType } from '../../enums/weld-joint-status.enum';
import { Welder, Wps } from '../../models/welding.model';
import { generateId } from '../../utils/id.utils';

export const MOCK_ACTOR = 'You (demo)';
const SOCKET_WELD_MAX_INCH = 2;

export function fail(code: AppErrorCode, message: string): never {
  throw { code, message } satisfies AppError;
}

export function assertRule(result: RuleResult): void {
  if (!result.allowed) {
    fail('RULE_VIOLATION', result.reason ?? MESSAGES.common.genericError);
  }
}

export function now(): string {
  return new Date().toISOString();
}

export function audit() {
  const at = now();
  return { id: generateId(), organizationId: MOCK_ORG_ID, createdAt: at, updatedAt: at };
}

/**
 * In-memory database shared by every mock repository (phase 1 only), so a change in one
 * module (a logged weld, a dispatched shipment) shows up in all the others.
 */
@Injectable({ providedIn: 'root' })
export class MockDb {
  projects: Project[] = [...MOCK_PROJECTS];
  spools: Spool[] = [...MOCK_SPOOLS];
  history: SpoolHistoryEntry[] = [...MOCK_SPOOL_HISTORY];
  joints: WeldJoint[] = [...MOCK_WELD_JOINTS];
  welders: Welder[] = [...MOCK_WELDERS];
  wps: Wps[] = [...MOCK_WPS];
  heats: HeatNumber[] = [...MOCK_HEATS];
  issues: MaterialIssue[] = [...MOCK_MATERIAL_ISSUES];
  ndt: NdtRecord[] = [...MOCK_NDT];
  ncrs: Ncr[] = [...MOCK_NCRS];
  surface: SurfaceRecord[] = [...MOCK_SURFACE];
  shipments: Shipment[] = [...MOCK_SHIPMENTS];
  paintSystems: PaintSystem[] = [...MOCK_PAINT_SYSTEMS];
  paintItems: PaintItem[] = [...MOCK_PAINT_ITEMS];
  paintRecords: PaintStepRecord[] = [...MOCK_PAINT_RECORDS];
  users: UserAccount[] = MOCK_USERS.map((u, i) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    jobTitle: u.jobTitle,
    active: true,
    lastSignInAt: new Date(Date.now() - (i + 1) * 5_400_000).toISOString(),
  }));
  settings: OrganizationSettings = {
    companyName: 'SpoolX Fabrication (Mussafah)',
    yardLocation: 'ICAD 1, Mussafah, Abu Dhabi',
    timezone: 'Asia/Dubai',
    weldingRejectThresholdPercent: 5,
    welderExpiryWarningDays: 30,
  };

  spool(id: string): Spool {
    return this.spools.find((s) => s.id === id) ?? fail('NOT_FOUND', MESSAGES.spools.notFound);
  }

  spoolNo(id: string): string {
    return this.spools.find((s) => s.id === id)?.spoolNo ?? '';
  }

  openNcrCount(spoolId: string): number {
    return this.ncrs.filter((n) => n.spoolId === spoolId && n.status === NcrStatus.Open).length;
  }

  updateSpool(id: string, patch: Partial<Spool>): Spool {
    const updated = { ...this.spool(id), ...patch, updatedAt: now() };
    this.spools = this.spools.map((s) => (s.id === id ? updated : s));
    return updated;
  }

  /**
   * Creates the spool's weld joints W1, W2, ... as pending, so welding can be logged.
   * Small bore (2 inch and below) is socket welded, larger sizes butt welded.
   */
  addPlannedJoints(spool: Spool): void {
    const weldType = spool.sizeInch <= SOCKET_WELD_MAX_INCH ? WeldType.Socket : WeldType.Butt;
    for (let i = 1; i <= spool.jointCount; i++) {
      this.joints.push({
        ...audit(),
        spoolId: spool.id,
        jointNo: `W${i}`,
        weldType,
        sizeInch: spool.sizeInch,
        status: WeldJointStatus.Pending,
        repairCount: 0,
      });
    }
  }

  /** Changes a spool's stage, writes history and creates follow-up records. */
  moveSpool(id: string, status: SpoolStatus, note?: string): Spool {
    const spool = this.updateSpool(id, { status });
    this.history.push({ id: generateId(), spoolId: id, status, at: now(), by: MOCK_ACTOR, note });
    if (status === SpoolStatus.SurfaceTreatment && !this.surface.some((r) => r.spoolId === id)) {
      const stainless = [
        MaterialGrade.A312Tp304L,
        MaterialGrade.A312Tp316L,
        MaterialGrade.A790Duplex,
      ].includes(spool.material);
      this.surface.push({
        ...audit(),
        spoolId: id,
        system: stainless ? SurfaceSystem.PicklingPassivation : SurfaceSystem.BlastEpoxy,
        status: SurfaceStatus.Queued,
        specifiedDftMicrons: stainless ? 0 : 250,
      });
    }
    return spool;
  }
}
