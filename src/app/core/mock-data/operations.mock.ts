import { MATERIAL_LOCATIONS, SUPPLIERS, UAE_DESTINATIONS } from '../constants/material.constants';
import { SPOOL_STAGE_FLOW } from '../constants/status.constants';
import { MaterialGrade } from '../enums/material-grade.enum';
import { HeatStatus, MaterialForm, MaterialUnit } from '../enums/material.enums';
import { NcrSeverity, NcrStatus, NdtMethod, NdtResult } from '../enums/quality.enums';
import { ShipmentStatus } from '../enums/shipment-status.enum';
import { SpoolStatus } from '../enums/spool-status.enum';
import { SurfaceStatus, SurfaceSystem } from '../enums/surface.enums';
import { WeldJointStatus, WeldType } from '../enums/weld-joint-status.enum';
import { WeldProcess } from '../enums/welding.enums';
import { HeatNumber, MaterialIssue } from '../models/material.model';
import { Ncr, NdtRecord } from '../models/quality.model';
import { Shipment } from '../models/shipment.model';
import { Spool } from '../models/spool.model';
import { SurfaceRecord } from '../models/surface.model';
import { Welder, Wps } from '../models/welding.model';
import { MOCK_PROJECTS } from './projects.mock';
import { daysAgo, daysFromNow, MOCK_ORG_ID, SeedRandom } from './seed-random';
import { MOCK_SPOOLS, MOCK_WELD_JOINTS } from './spools.mock';

const rnd = new SeedRandom(971);
const ALL_GRADES = Object.values(MaterialGrade);
const audit = (age: number) => ({
  id: rnd.uuid(),
  organizationId: MOCK_ORG_ID,
  createdAt: daysAgo(age),
  updatedAt: daysAgo(Math.max(0, age - 3)),
});
const stage = (status: SpoolStatus): number =>
  status === SpoolStatus.Repair
    ? SPOOL_STAGE_FLOW.indexOf(SpoolStatus.Ndt)
    : SPOOL_STAGE_FLOW.indexOf(status);
const reached = (spool: Spool, status: SpoolStatus): boolean =>
  spool.status !== SpoolStatus.OnHold && stage(spool.status) >= stage(status);

// ---------------------------------------------------------------- Welders and WPS

const welder = (
  code: string,
  fullName: string,
  nationality: string,
  processes: WeldProcess[],
  grades: MaterialGrade[],
  expiresInDays: number,
  active = true,
): Welder => ({
  ...audit(400),
  code,
  fullName,
  nationality,
  processes,
  qualifiedGrades: grades,
  certificateNo: `WQT-${code.slice(2)}-${2025 + (expiresInDays > 300 ? 1 : 0)}`,
  qualifiedOn: daysAgo(365 * 2 - expiresInDays),
  expiresOn: daysFromNow(expiresInDays),
  active,
});

export const MOCK_WELDERS: readonly Welder[] = [
  welder(
    'W-0114',
    'Suresh Kumar',
    'India',
    [WeldProcess.GtawSmaw, WeldProcess.Smaw],
    ALL_GRADES,
    410,
  ),
  welder(
    'W-0187',
    'Arnel Santos',
    'Philippines',
    [WeldProcess.GtawSmaw, WeldProcess.Gtaw],
    ALL_GRADES,
    220,
  ),
  welder(
    'W-0231',
    'Muhammad Tariq',
    'Pakistan',
    [WeldProcess.GtawSmaw, WeldProcess.Fcaw],
    ALL_GRADES,
    18,
  ),
  welder(
    'W-0276',
    'Bijoy Thomas',
    'India',
    [WeldProcess.Gtaw, WeldProcess.GtawSmaw],
    ALL_GRADES,
    300,
  ),
  welder(
    'W-0302',
    'Ramesh Thapa',
    'Nepal',
    [WeldProcess.GtawSmaw, WeldProcess.Smaw],
    ALL_GRADES,
    150,
  ),
  welder('W-0349', 'Ahmed Hassan', 'Egypt', [WeldProcess.GtawSmaw], ALL_GRADES, 26),
  welder(
    'W-0412',
    'Kamal Perera',
    'Sri Lanka',
    [WeldProcess.Smaw],
    [MaterialGrade.A106GrB, MaterialGrade.A333Gr6],
    -9,
  ),
  welder(
    'W-0455',
    'Joel Fernandes',
    'India',
    [WeldProcess.Gtaw],
    [MaterialGrade.A312Tp304L, MaterialGrade.A312Tp316L],
    240,
  ),
  welder(
    'W-0501',
    'Faisal Rahim',
    'Bangladesh',
    [WeldProcess.Smaw],
    [MaterialGrade.A106GrB],
    90,
    false,
  ),
];

const wps = (
  wpsNo: string,
  process: WeldProcess,
  grades: MaterialGrade[],
  range: string,
  approved = true,
): Wps => ({
  ...audit(500),
  wpsNo,
  revision: approved ? '2' : '0',
  process,
  grades,
  thicknessRange: range,
  pqrNo: wpsNo.replace('WPS', 'PQR'),
  approved,
});

export const MOCK_WPS: readonly Wps[] = [
  wps('WPS-CS-001', WeldProcess.GtawSmaw, [MaterialGrade.A106GrB], '3 – 38 mm'),
  wps('WPS-LTCS-002', WeldProcess.GtawSmaw, [MaterialGrade.A333Gr6], '3 – 25 mm'),
  wps('WPS-SS-003', WeldProcess.Gtaw, [MaterialGrade.A312Tp304L], '2 – 18 mm'),
  wps('WPS-SS-004', WeldProcess.Gtaw, [MaterialGrade.A312Tp316L], '2 – 18 mm'),
  wps('WPS-AS-005', WeldProcess.GtawSmaw, [MaterialGrade.A335P11], '5 – 40 mm'),
  wps('WPS-DSS-007', WeldProcess.Gtaw, [MaterialGrade.A790Duplex], '2 – 20 mm'),
  wps('WPS-CS-009', WeldProcess.Fcaw, [MaterialGrade.A106GrB], '6 – 50 mm', false),
];

// ---------------------------------------------------------------- Materials

const heats: HeatNumber[] = [];
const issues: MaterialIssue[] = [];
const storeKeeper = 'Imran Qureshi';

for (const project of MOCK_PROJECTS) {
  const spools = MOCK_SPOOLS.filter((s) => s.projectId === project.id);
  const grades = [...new Set(spools.map((s) => s.material))];
  for (const grade of grades) {
    const gradeSpools = spools.filter((s) => s.material === grade);
    const size = gradeSpools[0]?.sizeInch ?? 6;
    const schedule = gradeSpools[0]?.schedule ?? 'SCH 40';
    const pipeHeat: HeatNumber = {
      ...audit(rnd.int(60, 130)),
      heatNo: `H${rnd.int(10, 99)}${String.fromCharCode(65 + rnd.int(0, 25))}${rnd.int(1000, 9999)}`,
      projectId: project.id,
      grade,
      form: MaterialForm.Pipe,
      sizeInch: size,
      schedule,
      quantity: 0,
      issuedQuantity: 0,
      unit: MaterialUnit.Metre,
      supplier: rnd.pick(SUPPLIERS),
      poNumber: project.poNumber,
      mtcNo: `MTC-${rnd.int(100000, 999999)}`,
      status: HeatStatus.Accepted,
      location: rnd.pick(MATERIAL_LOCATIONS.slice(0, 4)),
      receivedAt: daysAgo(rnd.int(40, 120)),
    };
    let issued = 0;
    for (const spool of gradeSpools) {
      if (spool.status === SpoolStatus.NotStarted) {
        continue;
      }
      const quantity = rnd.int(2, 7);
      issued += quantity;
      issues.push({
        id: rnd.uuid(),
        heatId: pipeHeat.id,
        spoolId: spool.id,
        quantity,
        issuedAt: spool.createdAt,
        issuedBy: storeKeeper,
      });
    }
    heats.push({ ...pipeHeat, issuedQuantity: issued, quantity: issued + rnd.int(12, 60) });
    heats.push({
      ...audit(rnd.int(30, 90)),
      heatNo: `F${rnd.int(10, 99)}${rnd.int(10000, 99999)}`,
      projectId: project.id,
      grade,
      form: rnd.pick([
        MaterialForm.Elbow,
        MaterialForm.Tee,
        MaterialForm.Flange,
        MaterialForm.Reducer,
      ]),
      sizeInch: size,
      schedule,
      quantity: rnd.int(10, 40),
      issuedQuantity: 0,
      unit: MaterialUnit.Piece,
      supplier: rnd.pick(SUPPLIERS),
      poNumber: project.poNumber,
      mtcNo: `MTC-${rnd.int(100000, 999999)}`,
      status: HeatStatus.Accepted,
      location: rnd.pick(MATERIAL_LOCATIONS.slice(0, 4)),
      receivedAt: daysAgo(rnd.int(20, 90)),
    });
  }
}

// Edge cases: waiting for inspection, missing MTC, quarantined after a mismatch.
const edgeProject = MOCK_PROJECTS[0];
if (edgeProject) {
  const base = {
    projectId: edgeProject.id,
    grade: MaterialGrade.A106GrB,
    sizeInch: 8,
    schedule: 'SCH 40',
    issuedQuantity: 0,
    unit: MaterialUnit.Metre,
    poNumber: edgeProject.poNumber,
  };
  heats.push(
    {
      ...audit(2),
      ...base,
      heatNo: 'H58K2210',
      form: MaterialForm.Pipe,
      quantity: 36,
      supplier: SUPPLIERS[0],
      mtcNo: 'MTC-771204',
      status: HeatStatus.PendingInspection,
      location: 'Pipe yard 1',
      receivedAt: daysAgo(1),
    },
    {
      ...audit(5),
      ...base,
      heatNo: 'H61B0457',
      form: MaterialForm.Pipe,
      quantity: 24,
      supplier: SUPPLIERS[1],
      status: HeatStatus.Accepted,
      location: 'Pipe yard 2',
      receivedAt: daysAgo(4),
      remarks: 'MTC to follow from supplier.',
    },
    {
      ...audit(12),
      ...base,
      heatNo: 'H44Z9031',
      form: MaterialForm.Pipe,
      quantity: 18,
      supplier: SUPPLIERS[2],
      mtcNo: 'MTC-640022',
      status: HeatStatus.Quarantined,
      location: 'Quarantine area',
      receivedAt: daysAgo(11),
      remarks: 'Heat number on pipe does not match MTC. NCR raised with supplier.',
    },
  );
}

export const MOCK_HEATS: readonly HeatNumber[] = heats;
export const MOCK_MATERIAL_ISSUES: readonly MaterialIssue[] = issues;

// ---------------------------------------------------------------- NDT and NCRs

const inspectors = ['Fatima Al Suwaidi', 'Omar Haddad', 'Vikram Rao (RT Level II)'];
const ndt: NdtRecord[] = [];
let reportSeq = 2300;
const spoolById = new Map(MOCK_SPOOLS.map((s) => [s.id, s]));

for (const joint of MOCK_WELD_JOINTS) {
  const spool = spoolById.get(joint.spoolId);
  if (!spool || !reached(spool, SpoolStatus.Ndt) || !joint.weldedAt) {
    continue;
  }
  const tested =
    spool.ndtPercent >= 100 ||
    joint.status === WeldJointStatus.Rejected ||
    joint.status === WeldJointStatus.Repaired ||
    joint.jointNo === 'W1' ||
    rnd.chance(spool.ndtPercent / 100);
  if (!tested) {
    continue;
  }
  const method =
    joint.weldType === WeldType.Butt
      ? rnd.pick([NdtMethod.Rt, NdtMethod.Rt, NdtMethod.Ut])
      : spool.material === MaterialGrade.A106GrB
        ? NdtMethod.Mt
        : NdtMethod.Pt;
  const record = (result: NdtResult, age: number, defect?: string): NdtRecord => ({
    ...audit(age),
    reportNo: `NDT-${method}-${++reportSeq}`,
    spoolId: spool.id,
    jointId: joint.id,
    jointNo: joint.jointNo,
    method,
    result,
    inspector: rnd.pick(inspectors),
    requestedAt: daysAgo(age),
    inspectedAt: result === NdtResult.Pending ? undefined : daysAgo(Math.max(0, age - 1)),
    defect,
  });
  const pending = spool.status === SpoolStatus.Ndt && joint.status === WeldJointStatus.Welded;
  if (joint.status === WeldJointStatus.Repaired) {
    ndt.push(record(NdtResult.Rejected, 20, 'Porosity cluster'), record(NdtResult.Accepted, 12));
  } else if (joint.status === WeldJointStatus.Rejected) {
    ndt.push(record(NdtResult.Rejected, 3, 'Lack of fusion'));
  } else {
    ndt.push(
      record(pending ? NdtResult.Pending : NdtResult.Accepted, pending ? 1 : rnd.int(4, 30)),
    );
  }
}

export const MOCK_NDT: readonly NdtRecord[] = ndt;

const ncr = (
  seq: number,
  spool: Spool | undefined,
  title: string,
  description: string,
  severity: NcrSeverity,
  open: boolean,
  age: number,
  action?: string,
): Ncr[] =>
  spool
    ? [
        {
          ...audit(age),
          ncrNo: `NCR-24-${String(seq).padStart(3, '0')}`,
          spoolId: spool.id,
          title,
          description,
          severity,
          status: open ? NcrStatus.Open : NcrStatus.Closed,
          raisedBy: rnd.pick(inspectors),
          raisedAt: daysAgo(age),
          closedAt: open ? undefined : daysAgo(Math.max(0, age - 4)),
          correctiveAction: action,
        },
      ]
    : [];

const firstWith = (status: SpoolStatus, skip = 0) =>
  MOCK_SPOOLS.filter((s) => s.status === status)[skip];

export const MOCK_NCRS: readonly Ncr[] = [
  ...ncr(
    41,
    firstWith(SpoolStatus.Repair),
    'RT reject on joint, lack of fusion',
    'Radiograph shows lack of side-wall fusion over 18 mm. Repair per WPS and re-radiograph.',
    NcrSeverity.Major,
    true,
    3,
  ),
  ...ncr(
    42,
    firstWith(SpoolStatus.OnHold),
    'ISO revision mismatch',
    'Spool fabricated to Rev B; client issued Rev C with changed branch orientation.',
    NcrSeverity.Minor,
    true,
    9,
  ),
  ...ncr(
    43,
    firstWith(SpoolStatus.FinalQc),
    'Flange face damage',
    'Scratch across the raised face of the 6" WN flange found at final inspection.',
    NcrSeverity.Minor,
    true,
    2,
  ),
  ...ncr(
    37,
    firstWith(SpoolStatus.Dispatched),
    'DFT below specification',
    'Measured 210 µm against 250 µm specified on two readings.',
    NcrSeverity.Minor,
    false,
    30,
    'Additional top coat applied and re-measured at 265 µm.',
  ),
  ...ncr(
    35,
    firstWith(SpoolStatus.Packed),
    'Missing heat number transfer',
    'Heat number not transferred to cut pipe piece before fit-up.',
    NcrSeverity.Minor,
    false,
    40,
    'Heat number verified against cutting list and re-stencilled.',
  ),
];

// ---------------------------------------------------------------- Surface treatment

const surfaceSystem = (grade: MaterialGrade): SurfaceSystem => {
  switch (grade) {
    case MaterialGrade.A312Tp304L:
    case MaterialGrade.A312Tp316L:
    case MaterialGrade.A790Duplex:
      return SurfaceSystem.PicklingPassivation;
    case MaterialGrade.A333Gr6:
      return SurfaceSystem.BlastZincEpoxy;
    default:
      return rnd.chance(0.2) ? SurfaceSystem.Galvanizing : SurfaceSystem.BlastEpoxy;
  }
};

const specifiedDft = (system: SurfaceSystem): number =>
  ({
    [SurfaceSystem.BlastEpoxy]: 250,
    [SurfaceSystem.BlastZincEpoxy]: 320,
    [SurfaceSystem.Galvanizing]: 85,
    [SurfaceSystem.PicklingPassivation]: 0,
  })[system];

export const MOCK_SURFACE: readonly SurfaceRecord[] = MOCK_SPOOLS.filter((s) =>
  reached(s, SpoolStatus.SurfaceTreatment),
).map((spool) => {
  const system = surfaceSystem(spool.material);
  const spec = specifiedDft(system);
  const done = spool.status !== SpoolStatus.SurfaceTreatment;
  const inProgress = !done && rnd.chance(0.5);
  return {
    ...audit(10),
    spoolId: spool.id,
    system,
    status: done
      ? SurfaceStatus.Completed
      : inProgress
        ? SurfaceStatus.InProgress
        : SurfaceStatus.Queued,
    specifiedDftMicrons: spec,
    dftMicrons: done && spec ? spec + rnd.int(5, 60) : undefined,
    startedAt: done || inProgress ? daysAgo(rnd.int(3, 12)) : undefined,
    completedAt: done ? daysAgo(rnd.int(1, 3)) : undefined,
    inspector: done ? rnd.pick(inspectors) : undefined,
  };
});

// ---------------------------------------------------------------- Shipments

const shipments: Shipment[] = [];
let shipmentSeq = 120;
const drivers = ['Sajid Ali', 'Ravi Shankar', 'Abdullah Noor', 'Manoj Pillai'];
const destinationFor = (projectIndex: number) =>
  UAE_DESTINATIONS[projectIndex % UAE_DESTINATIONS.length] ?? UAE_DESTINATIONS[0];

MOCK_PROJECTS.forEach((project, index) => {
  const dispatched = MOCK_SPOOLS.filter(
    (s) => s.projectId === project.id && s.status === SpoolStatus.Dispatched,
  );
  for (let i = 0; i < dispatched.length; i += 4) {
    const group = dispatched.slice(i, i + 4);
    const age = rnd.int(1, 20);
    const delivered = age > 4;
    shipments.push({
      ...audit(age + 2),
      shipmentNo: `SHP-${++shipmentSeq}`,
      projectId: project.id,
      destination: destinationFor(index),
      vehicleNo: `AD ${rnd.int(1, 19)} ${rnd.int(10000, 99999)}`,
      driverName: rnd.pick(drivers),
      status: delivered ? ShipmentStatus.Delivered : ShipmentStatus.Dispatched,
      plannedDate: daysAgo(age + 1),
      dispatchedAt: daysAgo(age),
      deliveredAt: delivered ? daysAgo(age - 1) : undefined,
      spoolIds: group.map((s) => s.id),
    });
  }
});

export const MOCK_SHIPMENTS: readonly Shipment[] = shipments;
