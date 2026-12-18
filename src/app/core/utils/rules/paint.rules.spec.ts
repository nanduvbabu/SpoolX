import { describe, expect, it } from 'vitest';
import { PaintStage, PaintStep, SurfacePrepGrade } from '../../enums/paint.enums';
import { PaintSystem } from '../../models/paint.model';
import {
  canRecordPaintStep,
  checkConditions,
  dewPointC,
  failedChecks,
  nextPaintStep,
  paintStepChecks,
  paintStepsFor,
  paintTotals,
} from './paint.rules';

const audit = { organizationId: 'org', createdAt: '', updatedAt: '' };
const threeCoat: PaintSystem = {
  ...audit,
  id: 'ps-1',
  code: 'PS-01',
  name: 'Three coat',
  surfacePrep: SurfacePrepGrade.Sa2Half,
  profileMinMicrons: 50,
  profileMaxMicrons: 75,
  primer: { product: 'Zinc epoxy', dftMinMicrons: 60, dftMaxMicrons: 80 },
  intermediate: { product: 'Epoxy MIO', dftMinMicrons: 120, dftMaxMicrons: 150 },
  final: { product: 'Polyurethane', dftMinMicrons: 50, dftMaxMicrons: 70 },
  colour: 'RAL 7035',
  active: true,
};
const twoCoat: PaintSystem = { ...threeCoat, id: 'ps-2', code: 'PS-02', intermediate: undefined };
const goodAir = { airTempC: 30, relativeHumidity: 60, steelTempC: 35 };
const item = (stage: PaintStage, paintSystemId = 'ps-1') => ({
  markNo: 'SP-1',
  stage,
  paintSystemId,
  receivedOn: '2026-12-01T08:00:00Z',
});
const today = new Date('2026-12-14T10:00:00Z');

describe('paint steps', () => {
  it('skips the intermediate coat when the system has none', () => {
    expect(paintStepsFor(threeCoat)).toContain(PaintStep.Intermediate);
    expect(paintStepsFor(twoCoat)).not.toContain(PaintStep.Intermediate);
    expect(nextPaintStep(PaintStage.Primed, threeCoat)).toBe(PaintStep.Intermediate);
    expect(nextPaintStep(PaintStage.Primed, twoCoat)).toBe(PaintStep.Final);
  });

  it('runs from blasting to dispatch and then stops', () => {
    expect(nextPaintStep(PaintStage.Received, threeCoat)).toBe(PaintStep.Blasting);
    expect(nextPaintStep(PaintStage.FinalCoated, threeCoat)).toBe(PaintStep.Preservation);
    expect(nextPaintStep(PaintStage.Packed, threeCoat)).toBe(PaintStep.Dispatch);
    expect(nextPaintStep(PaintStage.Dispatched, threeCoat)).toBeUndefined();
  });
});

describe('paint QC checks', () => {
  it('computes the dew point', () => {
    expect(dewPointC(20, 50)).toBe(9.3);
    expect(dewPointC(30, 70)).toBe(23.9);
  });

  it('needs humidity at most 85% and steel 3 °C above the dew point', () => {
    expect(failedChecks(checkConditions(goodAir))).toEqual([]);
    expect(failedChecks(checkConditions({ ...goodAir, relativeHumidity: 90 }))).toHaveLength(1);
    // Dew point 23.9 °C: steel at 26 °C is only 2.1 °C above it.
    expect(
      failedChecks(checkConditions({ airTempC: 30, relativeHumidity: 70, steelTempC: 26 })),
    ).toHaveLength(1);
  });

  it('checks cleanliness and profile when blasting', () => {
    const ok = { conditions: goodAir, surfacePrep: SurfacePrepGrade.Sa3, profileMicrons: 60 };
    expect(failedChecks(paintStepChecks(PaintStep.Blasting, ok, threeCoat))).toEqual([]);
    const poor = { ...ok, surfacePrep: SurfacePrepGrade.Sa2, profileMicrons: 40 };
    expect(failedChecks(paintStepChecks(PaintStep.Blasting, poor, threeCoat))).toHaveLength(2);
  });

  it('checks average and lowest DFT against the coat', () => {
    const ok = { conditions: goodAir, dftAvgMicrons: 70, dftLowestMicrons: 50 };
    expect(failedChecks(paintStepChecks(PaintStep.Primer, ok, threeCoat))).toEqual([]);
    // Lowest allowed reading is 80% of 60 µm = 48 µm.
    const thin = { ...ok, dftAvgMicrons: 55, dftLowestMicrons: 45 };
    expect(failedChecks(paintStepChecks(PaintStep.Primer, thin, threeCoat))).toHaveLength(2);
    const thick = { ...ok, dftAvgMicrons: 200, dftLowestMicrons: 150 };
    expect(failedChecks(paintStepChecks(PaintStep.Intermediate, thick, threeCoat))).toHaveLength(1);
  });

  it('has no checks for packing and dispatch', () => {
    expect(paintStepChecks(PaintStep.Dispatch, {}, threeCoat)).toEqual([]);
  });
});

describe('recording a step', () => {
  const systems = [threeCoat, twoCoat];

  it('needs items that wait for the step', () => {
    expect(canRecordPaintStep([], PaintStep.Blasting, systems, '2026-12-10', today).allowed).toBe(
      false,
    );
    const waiting = [item(PaintStage.Received)];
    expect(canRecordPaintStep(waiting, PaintStep.Blasting, systems, '2026-12-10', today)).toEqual({
      allowed: true,
    });
    expect(
      canRecordPaintStep(waiting, PaintStep.Primer, systems, '2026-12-10', today).allowed,
    ).toBe(false);
  });

  it('rejects dates in the future or before the item arrived', () => {
    const waiting = [item(PaintStage.Received)];
    expect(
      canRecordPaintStep(waiting, PaintStep.Blasting, systems, '2026-12-15', today).allowed,
    ).toBe(false);
    expect(
      canRecordPaintStep(waiting, PaintStep.Blasting, systems, '2026-11-30', today).allowed,
    ).toBe(false);
  });

  it('keeps one paint system per batch, except for packing and dispatch', () => {
    const mixed = [item(PaintStage.Received), item(PaintStage.Received, 'ps-2')];
    expect(
      canRecordPaintStep(mixed, PaintStep.Blasting, systems, '2026-12-10', today).allowed,
    ).toBe(false);
    const packed = [item(PaintStage.Packed), item(PaintStage.Packed, 'ps-2')];
    expect(
      canRecordPaintStep(packed, PaintStep.Dispatch, systems, '2026-12-10', today).allowed,
    ).toBe(true);
  });

  it('adds up pieces, weight and area', () => {
    expect(
      paintTotals([
        { quantity: 2, weightKg: 100, areaM2: 1.25 },
        { quantity: 3, weightKg: 50 },
      ]),
    ).toEqual({ items: 2, pieces: 5, weightKg: 150, areaM2: 1.3 });
  });
});
