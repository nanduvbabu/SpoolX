import { MESSAGES } from '../../constants/messages.constants';
import {
  PAINT_QC_LIMITS,
  PAINT_STEP_CONFIG,
  PAINT_STEP_FLOW,
  SURFACE_PREP_LABELS,
  SURFACE_PREP_ORDER,
} from '../../constants/paint.constants';
import { PaintStage, PaintStep } from '../../enums/paint.enums';
import { RuleResult } from '../../models/common.model';
import { localDay, toDateOnly } from '../date.utils';
import {
  PaintCoat,
  PaintConditions,
  PaintItem,
  PaintStepReadings,
  PaintSystem,
  PaintTotals,
} from '../../models/paint.model';

const C = MESSAGES.paint.checksText;
const R = MESSAGES.rules;

/** One QC check on recorded readings, worded for the inspector. */
export interface PaintCheck {
  readonly label: string;
  readonly passed: boolean;
}

/** The steps an item with this system goes through, in order. */
export function paintStepsFor(system: Pick<PaintSystem, 'intermediate'>): PaintStep[] {
  return PAINT_STEP_FLOW.filter((step) => step !== PaintStep.Intermediate || !!system.intermediate);
}

/** The step an item is waiting for, or undefined once it has been dispatched. */
export function nextPaintStep(
  stage: PaintStage,
  system: Pick<PaintSystem, 'intermediate'>,
): PaintStep | undefined {
  const steps = paintStepsFor(system);
  const done = steps.findIndex((step) => PAINT_STEP_CONFIG[step].doneStage === stage);
  return steps[done + 1];
}

/** The coat applied in a step, if the step applies one. */
export function coatFor(system: PaintSystem, step: PaintStep): PaintCoat | undefined {
  switch (step) {
    case PaintStep.Primer:
      return system.primer;
    case PaintStep.Intermediate:
      return system.intermediate;
    case PaintStep.Final:
      return system.final;
    default:
      return undefined;
  }
}

/** Blasting and coats are checked against a paint system; packing and dispatch are not. */
export function paintStepNeedsSystem(step: PaintStep): boolean {
  return PAINT_STEP_CONFIG[step].checked;
}

/** Dew point in °C from air temperature and relative humidity (Magnus formula), 1 decimal. */
export function dewPointC(airTempC: number, relativeHumidity: number): number {
  const b = 17.62;
  const c = 243.12;
  const humidity = Math.min(Math.max(relativeHumidity, 1), 100) / 100;
  const gamma = Math.log(humidity) + (b * airTempC) / (c + airTempC);
  return Math.round(((c * gamma) / (b - gamma)) * 10) / 10;
}

/** Humidity and dew point margin, checked before blasting or painting. */
export function checkConditions(conditions: PaintConditions): PaintCheck[] {
  const L = PAINT_QC_LIMITS;
  const margin =
    Math.round(
      (conditions.steelTempC - dewPointC(conditions.airTempC, conditions.relativeHumidity)) * 10,
    ) / 10;
  return [
    {
      label: C.humidity(conditions.relativeHumidity, L.maxRelativeHumidity),
      passed: conditions.relativeHumidity <= L.maxRelativeHumidity,
    },
    {
      label: C.dewPoint(margin.toFixed(1), L.minDewPointMarginC),
      passed: margin >= L.minDewPointMarginC,
    },
  ];
}

function prepRank(grade: PaintSystem['surfacePrep']): number {
  return SURFACE_PREP_ORDER.indexOf(grade);
}

/** Every check that applies to the step. Packing and dispatch have none. */
export function paintStepChecks(
  step: PaintStep,
  readings: PaintStepReadings,
  system: PaintSystem,
): PaintCheck[] {
  if (!paintStepNeedsSystem(step)) {
    return [];
  }
  const checks = readings.conditions ? checkConditions(readings.conditions) : [];
  if (step === PaintStep.Blasting) {
    if (readings.surfacePrep) {
      checks.push({
        label: C.cleanliness(
          SURFACE_PREP_LABELS[readings.surfacePrep],
          SURFACE_PREP_LABELS[system.surfacePrep],
        ),
        passed: prepRank(readings.surfacePrep) >= prepRank(system.surfacePrep),
      });
    }
    if (readings.profileMicrons !== undefined) {
      const value = readings.profileMicrons;
      checks.push({
        label: C.profile(value, system.profileMinMicrons, system.profileMaxMicrons),
        passed: value >= system.profileMinMicrons && value <= system.profileMaxMicrons,
      });
    }
    return checks;
  }
  const coat = coatFor(system, step);
  if (coat && readings.dftAvgMicrons !== undefined) {
    const avg = readings.dftAvgMicrons;
    checks.push({
      label: C.dftAvg(avg, coat.dftMinMicrons, coat.dftMaxMicrons),
      passed: avg >= coat.dftMinMicrons && avg <= coat.dftMaxMicrons,
    });
  }
  if (coat && readings.dftLowestMicrons !== undefined) {
    const lowest = Math.ceil(coat.dftMinMicrons * PAINT_QC_LIMITS.lowestReadingRatio);
    checks.push({
      label: C.dftLowest(readings.dftLowestMicrons, lowest),
      passed: readings.dftLowestMicrons >= lowest,
    });
  }
  return checks;
}

/** Labels of the checks that failed. An empty list means the step is accepted. */
export function failedChecks(checks: readonly PaintCheck[]): string[] {
  return checks.filter((c) => !c.passed).map((c) => c.label);
}

type StepItem = Pick<PaintItem, 'markNo' | 'stage' | 'paintSystemId' | 'receivedOn'>;

/**
 * Items can be recorded together when each is waiting for the step, the date is not in the
 * future or before an item arrived, and, for checked steps, they share one paint system.
 */
export function canRecordPaintStep(
  items: readonly StepItem[],
  step: PaintStep,
  systems: readonly PaintSystem[],
  doneOn: string,
  today: Date,
): RuleResult {
  if (!items.length) {
    return { allowed: false, reason: R.paintNoItems };
  }
  const day = localDay(doneOn);
  if (day > toDateOnly(today)) {
    return { allowed: false, reason: R.paintFutureDate };
  }
  const byId = new Map(systems.map((s) => [s.id, s]));
  for (const item of items) {
    const system = byId.get(item.paintSystemId);
    if (!system || nextPaintStep(item.stage, system) !== step) {
      return {
        allowed: false,
        reason: R.paintNotWaiting(item.markNo, PAINT_STEP_CONFIG[step].label),
      };
    }
    if (day < localDay(item.receivedOn)) {
      return { allowed: false, reason: R.paintBeforeReceipt(item.markNo) };
    }
  }
  if (paintStepNeedsSystem(step) && new Set(items.map((i) => i.paintSystemId)).size > 1) {
    return { allowed: false, reason: R.paintMixedSystems };
  }
  return { allowed: true };
}

type TotalsItem = Pick<PaintItem, 'quantity' | 'weightKg' | 'areaM2'>;

export function paintTotals(items: readonly TotalsItem[]): PaintTotals {
  return items.reduce<PaintTotals>(
    (sum, item) => ({
      items: sum.items + 1,
      pieces: sum.pieces + item.quantity,
      weightKg: sum.weightKg + item.weightKg,
      areaM2: Math.round((sum.areaM2 + (item.areaM2 ?? 0)) * 10) / 10,
    }),
    { items: 0, pieces: 0, weightKg: 0, areaM2: 0 },
  );
}
