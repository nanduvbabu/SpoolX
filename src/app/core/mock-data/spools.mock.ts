import { FABRICATION_BAYS, PIPE_SCHEDULES } from '../constants/material.constants';
import { SPOOL_STAGE_FLOW } from '../constants/status.constants';
import { MaterialGrade } from '../enums/material-grade.enum';
import { SpoolStatus } from '../enums/spool-status.enum';
import { UserRole } from '../enums/user-role.enum';
import { WeldJointStatus, WeldType } from '../enums/weld-joint-status.enum';
import { Spool, SpoolHistoryEntry } from '../models/spool.model';
import { WeldJoint } from '../models/weld-joint.model';
import { MOCK_PROJECTS } from './projects.mock';
import { MOCK_USERS } from './users.mock';
import { daysAgo, daysFromNow, MOCK_ORG_ID, MOCK_TODAY, SeedRandom } from './seed-random';

interface PipingSpec {
  readonly code: string;
  readonly material: MaterialGrade;
  readonly ndtPercent: number;
  readonly wps: string;
}

const SPECS: readonly PipingSpec[] = [
  { code: 'A1A', material: MaterialGrade.A106GrB, ndtPercent: 10, wps: 'WPS-CS-001' },
  { code: 'A1A', material: MaterialGrade.A106GrB, ndtPercent: 10, wps: 'WPS-CS-001' },
  { code: 'B1A', material: MaterialGrade.A312Tp316L, ndtPercent: 20, wps: 'WPS-SS-004' },
  { code: 'B2A', material: MaterialGrade.A312Tp304L, ndtPercent: 20, wps: 'WPS-SS-003' },
  { code: 'C2A', material: MaterialGrade.A333Gr6, ndtPercent: 20, wps: 'WPS-LTCS-002' },
  { code: 'D1N', material: MaterialGrade.A790Duplex, ndtPercent: 100, wps: 'WPS-DSS-007' },
  { code: 'E1A', material: MaterialGrade.A335P11, ndtPercent: 100, wps: 'WPS-AS-005' },
];

const SERVICES = ['P', 'P', 'HC', 'CW', 'FW', 'ST', 'IA'] as const;
const SIZES = [1.5, 2, 3, 4, 6, 6, 8, 10, 12, 16] as const;
const WELDERS = ['W-0231', 'W-0187', 'W-0302', 'W-0114', 'W-0276', 'W-0349'] as const;

/** Weighted so most spools sit mid-production, like a real shop floor. */
const STATUS_POOL: readonly SpoolStatus[] = [
  SpoolStatus.NotStarted,
  SpoolStatus.MaterialIssued,
  SpoolStatus.MaterialIssued,
  SpoolStatus.FitUp,
  SpoolStatus.FitUp,
  SpoolStatus.FitUp,
  SpoolStatus.Welding,
  SpoolStatus.Welding,
  SpoolStatus.Welding,
  SpoolStatus.Welding,
  SpoolStatus.Visual,
  SpoolStatus.Ndt,
  SpoolStatus.Ndt,
  SpoolStatus.Repair,
  SpoolStatus.SurfaceTreatment,
  SpoolStatus.SurfaceTreatment,
  SpoolStatus.FinalQc,
  SpoolStatus.Packed,
  SpoolStatus.Dispatched,
  SpoolStatus.Dispatched,
];

const stageIndex = (status: SpoolStatus): number => SPOOL_STAGE_FLOW.indexOf(status);
const weldingIndex = stageIndex(SpoolStatus.Welding);

function jointsWeldedFor(status: SpoolStatus, jointCount: number, rnd: SeedRandom): number {
  if (status === SpoolStatus.Welding) {
    return rnd.int(0, jointCount - 1);
  }
  const index = status === SpoolStatus.Repair ? stageIndex(SpoolStatus.Ndt) : stageIndex(status);
  return index > weldingIndex ? jointCount : 0;
}

/** The stages a spool passed through to reach its current status. */
function pathTo(status: SpoolStatus, heldAt: SpoolStatus): SpoolStatus[] {
  if (status === SpoolStatus.OnHold) {
    return [...SPOOL_STAGE_FLOW.slice(0, stageIndex(heldAt) + 1), SpoolStatus.OnHold];
  }
  if (status === SpoolStatus.Repair) {
    return [...SPOOL_STAGE_FLOW.slice(0, stageIndex(SpoolStatus.Ndt) + 1), SpoolStatus.Repair];
  }
  return SPOOL_STAGE_FLOW.slice(0, stageIndex(status) + 1);
}

function buildMockData() {
  const rnd = new SeedRandom(20261214);
  const spools: Spool[] = [];
  const joints: WeldJoint[] = [];
  const history: SpoolHistoryEntry[] = [];
  const actors = MOCK_USERS.filter((u) => u.role !== UserRole.Client).map((u) => u.fullName);
  let lineSeq = 1040;

  for (const project of MOCK_PROJECTS) {
    const lineCount = rnd.int(3, 5);
    for (let l = 0; l < lineCount; l++) {
      lineSeq += rnd.int(1, 9);
      const spec = rnd.pick(SPECS);
      const size = rnd.pick(SIZES);
      const lineNo = `${size}"-${rnd.pick(SERVICES)}-${lineSeq}-${spec.code}`;
      const spoolsOnLine = rnd.int(3, 6);

      for (let s = 1; s <= spoolsOnLine; s++) {
        const id = rnd.uuid();
        const ageDays = rnd.int(8, 75);
        const jointCount = rnd.int(2, 12);
        let status = rnd.pick(STATUS_POOL);
        let holdReason: string | undefined;
        let heldAt = SpoolStatus.FitUp;
        const index = spools.length;

        // Deliberate edge cases for the demo.
        if (index === 3 || index === 41) {
          status = SpoolStatus.OnHold;
          heldAt = index === 3 ? SpoolStatus.FitUp : SpoolStatus.MaterialIssued;
          holdReason =
            index === 3
              ? 'Awaiting revised ISO drawing (Rev C) from client.'
              : 'Heat number mismatch against MTC. Material quarantined.';
        }
        if (index === 7) {
          status = SpoolStatus.Repair;
        }

        const path = pathTo(status, heldAt);
        const createdAt = daysAgo(ageDays);
        // One spool is stuck at fit-up for weeks to show the bottleneck view later.
        const stuck = index === 12;
        if (stuck) {
          status = SpoolStatus.FitUp;
          path.splice(0, path.length, ...pathTo(SpoolStatus.FitUp, heldAt));
        }
        const lastMoveDaysAgo = stuck ? 26 : rnd.int(0, Math.max(1, Math.floor(ageDays / 3)));
        const stepDays = path.length > 1 ? (ageDays - lastMoveDaysAgo) / (path.length - 1) : 0;

        path.forEach((stage, step) => {
          history.push({
            id: rnd.uuid(),
            spoolId: id,
            status: stage,
            at: daysAgo(ageDays - stepDays * step, rnd.int(0, 8)),
            by: rnd.pick(actors),
            note:
              stage === SpoolStatus.Repair
                ? 'RT shows lack of fusion on joint W3. Repair raised.'
                : stage === SpoolStatus.OnHold
                  ? holdReason
                  : undefined,
          });
        });

        const jointsWelded = jointsWeldedFor(
          status === SpoolStatus.OnHold ? heldAt : status,
          jointCount,
          rnd,
        );
        const spoolNo = `SP-${lineSeq}-${String(s).padStart(2, '0')}`;
        const updatedAt = daysAgo(lastMoveDaysAgo);
        const dueInDays = rnd.int(-6, 45);

        spools.push({
          id,
          organizationId: MOCK_ORG_ID,
          spoolNo,
          projectId: project.id,
          lineNo,
          isoDrawingNo: `ISO-${project.code}-${lineSeq}-${String(rnd.int(1, 3)).padStart(2, '0')}`,
          revision: rnd.pick(['0', 'A', 'B', '1']),
          sizeInch: size,
          schedule: rnd.pick(PIPE_SCHEDULES),
          material: spec.material,
          status,
          weightKg: Math.round(size * rnd.int(18, 60)),
          jointCount,
          jointsWelded,
          ndtPercent: spec.ndtPercent,
          bay: rnd.pick(FABRICATION_BAYS),
          requiredDate: daysFromNow(dueInDays),
          holdReason,
          remarks: rnd.chance(0.2) ? 'Hydrotest at site. Keep flange faces protected.' : undefined,
          createdAt,
          updatedAt,
        });

        const repairJoint = status === SpoolStatus.Repair ? rnd.int(1, jointCount) : -1;
        for (let j = 1; j <= jointCount; j++) {
          const welded = j <= jointsWelded;
          const pastNdt =
            stageIndex(status) > stageIndex(SpoolStatus.Ndt) || status === SpoolStatus.Repair;
          let jointStatus = WeldJointStatus.Pending;
          if (welded) {
            jointStatus = pastNdt ? WeldJointStatus.Accepted : WeldJointStatus.Welded;
          } else if (stageIndex(status) >= stageIndex(SpoolStatus.FitUp)) {
            jointStatus = WeldJointStatus.FitUpDone;
          }
          if (j === repairJoint) {
            jointStatus = WeldJointStatus.Rejected;
          }
          const repaired = pastNdt && jointStatus === WeldJointStatus.Accepted && rnd.chance(0.06);
          joints.push({
            id: rnd.uuid(),
            organizationId: MOCK_ORG_ID,
            spoolId: id,
            jointNo: `W${j}`,
            weldType:
              size <= 2 && rnd.chance(0.6)
                ? WeldType.Socket
                : rnd.chance(0.1)
                  ? WeldType.Fillet
                  : WeldType.Butt,
            sizeInch: size,
            welderCode: welded ? rnd.pick(WELDERS) : undefined,
            wpsNo: welded ? spec.wps : undefined,
            weldedAt: welded ? daysAgo(rnd.int(lastMoveDaysAgo, ageDays)) : undefined,
            status: repaired ? WeldJointStatus.Repaired : jointStatus,
            repairCount: j === repairJoint || repaired ? 1 : 0,
            createdAt,
            updatedAt,
          });
        }
      }
    }
  }

  return { spools, joints, history };
}

const data = buildMockData();

export const MOCK_SPOOLS: readonly Spool[] = data.spools;
export const MOCK_WELD_JOINTS: readonly WeldJoint[] = data.joints;
export const MOCK_SPOOL_HISTORY: readonly SpoolHistoryEntry[] = data.history;
export const MOCK_DATA_GENERATED_AT = MOCK_TODAY.toISOString();
