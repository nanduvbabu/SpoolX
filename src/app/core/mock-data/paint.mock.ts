import { PAINT_STEP_CONFIG } from '../constants/paint.constants';
import {
  PackingMethod,
  PaintItemType,
  PaintResult,
  PaintStage,
  PaintStep,
  SurfacePrepGrade,
} from '../enums/paint.enums';
import {
  PaintCoat,
  PaintItem,
  PaintStepReadings,
  PaintStepRecord,
  PaintSystem,
} from '../models/paint.model';
import {
  coatFor,
  dewPointC,
  failedChecks,
  paintStepChecks,
  paintStepsFor,
} from '../utils/rules/paint.rules';
import { MOCK_TODAY, MOCK_ORG_ID, SeedRandom } from './seed-random';

// Paint shop sample data. Fabricator names, delivery notes and items are invented.
const rnd = new SeedRandom(2412);
const HOUR_MS = 3_600_000;

const hoursAgo = (hours: number): string =>
  new Date(MOCK_TODAY.getTime() - Math.round(hours) * HOUR_MS).toISOString();

// ---------------------------------------------------------------- Paint systems

const coat = (product: string, min: number, max: number): PaintCoat => ({
  product,
  dftMinMicrons: min,
  dftMaxMicrons: max,
});

const system = (
  id: string,
  name: string,
  profile: readonly [number, number],
  primer: PaintCoat,
  intermediate: PaintCoat | undefined,
  final: PaintCoat,
  colour: string,
): PaintSystem => ({
  id,
  organizationId: MOCK_ORG_ID,
  createdAt: hoursAgo(24 * 200),
  updatedAt: hoursAgo(24 * 200),
  code: id.toUpperCase(),
  name,
  surfacePrep: SurfacePrepGrade.Sa2Half,
  profileMinMicrons: profile[0],
  profileMaxMicrons: profile[1],
  primer,
  intermediate,
  final,
  colour,
  active: true,
});

export const MOCK_PAINT_SYSTEMS: readonly PaintSystem[] = [
  system(
    'ps-01',
    'Carbon steel, atmospheric, up to 120 °C',
    [50, 75],
    coat('Zinc-rich epoxy primer', 60, 80),
    coat('Epoxy MIO intermediate', 120, 150),
    coat('Aliphatic polyurethane finish', 50, 70),
    'RAL 7035 light grey',
  ),
  system(
    'ps-02',
    'Carbon steel, insulated, up to 400 °C',
    [40, 70],
    coat('Inorganic zinc silicate', 65, 85),
    undefined,
    coat('Silicone aluminium, two coats', 40, 60),
    'Aluminium',
  ),
  system(
    'ps-03',
    'Structural steel, atmospheric',
    [50, 75],
    coat('Zinc phosphate epoxy primer', 60, 80),
    coat('High-build epoxy', 150, 200),
    coat('Polyurethane finish', 50, 70),
    'RAL 7038 agate grey',
  ),
  system(
    'ps-04',
    'Buried and immersed service',
    [75, 100],
    coat('Glass flake epoxy, coat 1', 350, 450),
    undefined,
    coat('Glass flake epoxy, coat 2', 350, 450),
    'Black',
  ),
  system(
    'ps-05',
    'Handrails, ladders and safety items',
    [50, 75],
    coat('Zinc-rich epoxy primer', 60, 80),
    coat('Epoxy MIO intermediate', 100, 125),
    coat('Polyurethane finish', 50, 70),
    'RAL 1003 signal yellow',
  ),
];

const systemsById = new Map(MOCK_PAINT_SYSTEMS.map((s) => [s.id, s]));

// ---------------------------------------------------------------- Deliveries and items

const FABRICATORS = {
  mafraq: 'Al Mafraq Steel Fabrication',
  coast: 'Gulf Coast Structures',
  delta: 'Delta Pipe Fabricators',
  reem: 'Reem Engineering Works',
} as const;

interface LineTemplate {
  readonly type: PaintItemType;
  readonly systemId: string;
}

/** What each project sends to the paint shop. */
const PROJECT_LINES: Readonly<Record<string, readonly LineTemplate[]>> = {
  'p-2401': [
    { type: PaintItemType.Spool, systemId: 'ps-01' },
    { type: PaintItemType.Spool, systemId: 'ps-01' },
    { type: PaintItemType.Spool, systemId: 'ps-02' },
    { type: PaintItemType.Support, systemId: 'ps-01' },
  ],
  'p-2402': [
    { type: PaintItemType.Spool, systemId: 'ps-02' },
    { type: PaintItemType.Structure, systemId: 'ps-03' },
    { type: PaintItemType.Plate, systemId: 'ps-03' },
  ],
  'p-2403': [
    { type: PaintItemType.Structure, systemId: 'ps-03' },
    { type: PaintItemType.Structure, systemId: 'ps-05' },
    { type: PaintItemType.Box, systemId: 'ps-01' },
  ],
  'p-2404': [
    { type: PaintItemType.Spool, systemId: 'ps-04' },
    { type: PaintItemType.Spool, systemId: 'ps-04' },
    { type: PaintItemType.Support, systemId: 'ps-01' },
  ],
  'p-2406': [
    { type: PaintItemType.Spool, systemId: 'ps-02' },
    { type: PaintItemType.Support, systemId: 'ps-01' },
  ],
};

/** Where dispatched items go, per project. */
const DESTINATIONS: Readonly<Record<string, string>> = {
  'p-2401': 'Habshan site laydown',
  'p-2402': 'Ruwais Industrial Complex gate 3',
  'p-2403': 'Mina Zayed jetty (for Das Island)',
  'p-2404': 'Bu Hasa field camp',
  'p-2406': 'Shah gas plant laydown',
};

const MARK_PREFIX: Readonly<Record<PaintItemType, string>> = {
  [PaintItemType.Spool]: 'SP',
  [PaintItemType.Structure]: 'ST',
  [PaintItemType.Box]: 'JB',
  [PaintItemType.Support]: 'SUP',
  [PaintItemType.Plate]: 'PL',
  [PaintItemType.Other]: 'MI',
};

/** Surface area per tonne of steel, by item type. */
const M2_PER_TONNE: Readonly<Record<PaintItemType, number>> = {
  [PaintItemType.Spool]: 15,
  [PaintItemType.Structure]: 28,
  [PaintItemType.Box]: 22,
  [PaintItemType.Support]: 26,
  [PaintItemType.Plate]: 25,
  [PaintItemType.Other]: 20,
};

const PACKING: Readonly<Record<PaintItemType, PackingMethod>> = {
  [PaintItemType.Spool]: PackingMethod.EndCaps,
  [PaintItemType.Structure]: PackingMethod.Bundled,
  [PaintItemType.Box]: PackingMethod.ShrinkWrap,
  [PaintItemType.Support]: PackingMethod.Pallet,
  [PaintItemType.Plate]: PackingMethod.Pallet,
  [PaintItemType.Other]: PackingMethod.Loose,
};

const STRUCTURES = [
  'Pipe rack beam',
  'Platform frame',
  'Ladder with safety cage',
  'Column with base plate',
  'Bracing set',
  'Access platform grating frame',
];
const BOXES = ['Junction box frame', 'Instrument enclosure', 'Cable tray box section'];
const SUPPORTS = ['Pipe shoe', 'Guide support', 'Trunnion support', 'U-bolt clamp set'];
const PLATES = ['Base plates 300×300', 'Stiffener plates'];
const SPOOL_SIZES = [2, 3, 4, 6, 8, 10, 12];
const VEHICLES = ['AD 1 48213', 'AD 2 11907', 'AD 5 30442', 'AD 1 77105'];
const QC = 'Fatima Al Suwaidi';
const FOREMAN = 'Joseph Mathew';
const DISPATCHER = 'Daniel Okafor';

interface DeliveryPlan {
  readonly dn: string;
  readonly from: string;
  readonly projectId: string;
  /** Days since the delivery arrived. */
  readonly age: number;
  readonly lines: number;
  /** Steps most items have passed; 99 means dispatched. */
  readonly done: number;
  /** A coat that failed once and was redone. */
  readonly failedOnce?: PaintStep;
  /** The next step was tried and failed: the items wait for rework. */
  readonly reworkNext?: boolean;
}

const PLANS: readonly DeliveryPlan[] = [
  { dn: 'DN-3301', from: FABRICATORS.mafraq, projectId: 'p-2401', age: 38, lines: 7, done: 99 },
  { dn: 'GCS-1187', from: FABRICATORS.coast, projectId: 'p-2403', age: 34, lines: 6, done: 99 },
  { dn: 'DN-3315', from: FABRICATORS.mafraq, projectId: 'p-2402', age: 29, lines: 6, done: 5 },
  {
    dn: 'DPF-0921',
    from: FABRICATORS.delta,
    projectId: 'p-2404',
    age: 25,
    lines: 6,
    done: 4,
    failedOnce: PaintStep.Final,
  },
  {
    dn: 'GCS-1203',
    from: FABRICATORS.coast,
    projectId: 'p-2403',
    age: 21,
    lines: 5,
    done: 3,
    failedOnce: PaintStep.Intermediate,
  },
  { dn: 'DN-3342', from: FABRICATORS.mafraq, projectId: 'p-2401', age: 17, lines: 7, done: 3 },
  { dn: 'REW-0448', from: FABRICATORS.reem, projectId: 'p-2406', age: 13, lines: 6, done: 2 },
  {
    dn: 'GCS-1219',
    from: FABRICATORS.coast,
    projectId: 'p-2402',
    age: 9,
    lines: 5,
    done: 1,
    reworkNext: true,
  },
  { dn: 'DN-3360', from: FABRICATORS.mafraq, projectId: 'p-2401', age: 6, lines: 6, done: 1 },
  { dn: 'DPF-0960', from: FABRICATORS.delta, projectId: 'p-2404', age: 3, lines: 5, done: 1 },
  { dn: 'GCS-1230', from: FABRICATORS.coast, projectId: 'p-2403', age: 1, lines: 4, done: 0 },
  { dn: 'REW-0452', from: FABRICATORS.reem, projectId: 'p-2406', age: 0, lines: 4, done: 0 },
];

const markCounters = new Map<string, number>();

function nextMark(type: PaintItemType, projectId: string): string {
  const key = `${type}|${projectId}`;
  const n = (markCounters.get(key) ?? 0) + 1;
  markCounters.set(key, n);
  return `${MARK_PREFIX[type]}-${projectId.slice(2)}-${String(n * 3 + 1).padStart(3, '0')}`;
}

function describeLine(
  type: PaintItemType,
  projectId: string,
): { text: string; quantity: number; kg: number } {
  switch (type) {
    case PaintItemType.Spool: {
      const size = rnd.pick(SPOOL_SIZES);
      const line = `${size}"-P-${projectId.slice(3)}${rnd.int(10, 89)}-A1A`;
      return { text: `${size}" spool, line ${line}`, quantity: 1, kg: size * rnd.int(35, 70) };
    }
    case PaintItemType.Structure: {
      const quantity = rnd.int(1, 4);
      return { text: rnd.pick(STRUCTURES), quantity, kg: quantity * rnd.int(180, 1400) };
    }
    case PaintItemType.Box: {
      const quantity = rnd.int(1, 3);
      return { text: rnd.pick(BOXES), quantity, kg: quantity * rnd.int(40, 160) };
    }
    case PaintItemType.Support: {
      const quantity = rnd.int(4, 20);
      return { text: rnd.pick(SUPPORTS), quantity, kg: quantity * rnd.int(8, 35) };
    }
    case PaintItemType.Plate: {
      const quantity = rnd.int(4, 12);
      return { text: rnd.pick(PLATES), quantity, kg: quantity * rnd.int(10, 40) };
    }
    default:
      return { text: 'Miscellaneous item', quantity: 1, kg: rnd.int(20, 200) };
  }
}

function conditions(): PaintStepReadings['conditions'] {
  const airTempC = rnd.int(22, 34);
  const relativeHumidity = rnd.int(38, 72);
  const dew = dewPointC(airTempC, relativeHumidity);
  return {
    airTempC,
    relativeHumidity,
    steelTempC: Math.max(airTempC + rnd.int(1, 5), Math.ceil(dew + 4)),
  };
}

function goodReadings(
  step: PaintStep,
  paintSystem: PaintSystem,
  type: PaintItemType,
  projectId: string,
  dispatchNo: string,
): PaintStepReadings {
  const coatSpec = coatFor(paintSystem, step);
  if (step === PaintStep.Blasting) {
    return {
      conditions: conditions(),
      surfacePrep: paintSystem.surfacePrep,
      profileMicrons: rnd.int(paintSystem.profileMinMicrons + 3, paintSystem.profileMaxMicrons - 3),
    };
  }
  if (coatSpec) {
    const avg = rnd.int(coatSpec.dftMinMicrons + 4, coatSpec.dftMaxMicrons - 4);
    return {
      conditions: conditions(),
      batchNo: `B-${rnd.int(24, 26)}-${String(rnd.int(100, 999))}`,
      dftAvgMicrons: avg,
      dftLowestMicrons: Math.max(Math.ceil(coatSpec.dftMinMicrons * 0.85), avg - rnd.int(6, 18)),
    };
  }
  if (step === PaintStep.Preservation) {
    return { packing: PACKING[type] };
  }
  return {
    dispatchNoteNo: dispatchNo,
    vehicleNo: rnd.pick(VEHICLES),
    destination: DESTINATIONS[projectId],
  };
}

function lowReadings(step: PaintStep, paintSystem: PaintSystem): PaintStepReadings {
  const coatSpec = coatFor(paintSystem, step) ?? paintSystem.primer;
  return {
    conditions: conditions(),
    batchNo: `B-25-${String(rnd.int(100, 999))}`,
    dftAvgMicrons: coatSpec.dftMinMicrons - rnd.int(6, 15),
    dftLowestMicrons: Math.floor(coatSpec.dftMinMicrons * 0.7),
  };
}

const items: PaintItem[] = [];
const records: PaintStepRecord[] = [];
let dispatchSeq = 5120;

for (const plan of PLANS) {
  const receivedHours = plan.age * 24 + rnd.int(1, 6);
  const lines = Array.from({ length: plan.lines }, () => {
    const template = rnd.pick(PROJECT_LINES[plan.projectId] ?? []);
    const info = describeLine(template.type, plan.projectId);
    const area = rnd.chance(0.12)
      ? undefined
      : Math.round((info.kg / 1000) * M2_PER_TONNE[template.type] * 10) / 10;
    return { template, info, area, mark: nextMark(template.type, plan.projectId) };
  });

  // Items of one paint system move through the shop together, as one batch per step.
  const systemIds = [...new Set(lines.map((l) => l.template.systemId))];
  for (const systemId of systemIds) {
    const paintSystem = systemsById.get(systemId);
    if (!paintSystem) {
      continue;
    }
    const steps = paintStepsFor(paintSystem);
    const done = Math.min(plan.done, steps.length);
    const group = lines.filter((l) => l.template.systemId === systemId);
    // The last item of a larger group sometimes lags one step behind.
    const lagging = group.length > 2 && done > 0 && done < steps.length && rnd.chance(0.5);
    const spacing = receivedHours / (done + 1.5);
    const dispatchNo = `PDN-${dispatchSeq++}`;
    const batches = steps.map(() => rnd.uuid());

    group.forEach((line, index) => {
      const itemDone = lagging && index === group.length - 1 ? done - 1 : done;
      const id = rnd.uuid();
      const add = (step: PaintStep, at: number, result: PaintResult, batchId: string) => {
        const readings =
          result === PaintResult.Accepted
            ? goodReadings(step, paintSystem, line.template.type, plan.projectId, dispatchNo)
            : lowReadings(step, paintSystem);
        const failures = failedChecks(paintStepChecks(step, readings, paintSystem));
        records.push({
          ...readings,
          id: rnd.uuid(),
          itemId: id,
          batchId,
          step,
          doneOn: hoursAgo(at),
          inspector:
            step === PaintStep.Dispatch
              ? DISPATCHER
              : step === PaintStep.Preservation
                ? FOREMAN
                : QC,
          result: failures.length ? PaintResult.Rejected : PaintResult.Accepted,
          failures,
          dewPointC: readings.conditions
            ? dewPointC(readings.conditions.airTempC, readings.conditions.relativeHumidity)
            : undefined,
          recordedBy: QC,
          recordedAt: hoursAgo(Math.max(0, at - 1)),
        });
      };

      for (let s = 0; s < itemDone; s++) {
        const step = steps[s];
        const batch = batches[s];
        if (!step || !batch) {
          continue;
        }
        const at = receivedHours - spacing * (s + 1);
        if (plan.failedOnce === step) {
          add(step, at + Math.min(8, spacing / 3), PaintResult.Rejected, rnd.uuid());
        }
        add(step, at, PaintResult.Accepted, batch);
      }
      const nextStep = steps[itemDone];
      const rework = plan.reworkNext && nextStep !== undefined && index < 3;
      if (rework && nextStep) {
        add(
          nextStep,
          receivedHours - spacing * (itemDone + 1),
          PaintResult.Rejected,
          batches[itemDone] ?? rnd.uuid(),
        );
      }
      const lastStep = steps[itemDone - 1];
      const lastRecord = records.filter((r) => r.itemId === id).at(-1);
      items.push({
        id,
        organizationId: MOCK_ORG_ID,
        createdAt: hoursAgo(receivedHours),
        updatedAt: lastRecord?.doneOn ?? hoursAgo(receivedHours),
        markNo: line.mark,
        projectId: plan.projectId,
        type: line.template.type,
        description: line.info.text,
        quantity: line.info.quantity,
        weightKg: line.info.kg,
        areaM2: line.area,
        paintSystemId: systemId,
        receivedFrom: plan.from,
        deliveryNoteNo: plan.dn,
        receivedOn: hoursAgo(receivedHours),
        stage: lastStep ? PAINT_STEP_CONFIG[lastStep].doneStage : PaintStage.Received,
        reworkStep: rework ? nextStep : undefined,
      });
    });
  }
}

export const MOCK_PAINT_ITEMS: readonly PaintItem[] = items;
export const MOCK_PAINT_RECORDS: readonly PaintStepRecord[] = records;
