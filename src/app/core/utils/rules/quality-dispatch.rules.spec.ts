import { describe, expect, it } from 'vitest';
import { NcrStatus, NdtResult } from '../../enums/quality.enums';
import { ShipmentStatus } from '../../enums/shipment-status.enum';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { SurfaceStatus } from '../../enums/surface.enums';
import {
  canAdvanceShipment,
  canChangeSurfaceRecord,
  canShipSpool,
  canUpdateSurface,
  nextShipmentStatus,
} from './dispatch.rules';
import { canCloseNcr, canRecordNdt, isRepeatFailure, rejectRatePercent } from './quality.rules';

describe('quality rules', () => {
  it('records NDT once and flags repeat failures', () => {
    expect(canRecordNdt({ result: NdtResult.Pending }).allowed).toBe(true);
    expect(canRecordNdt({ result: NdtResult.Accepted }).allowed).toBe(false);
    expect(isRepeatFailure({ repairCount: 0 })).toBe(false);
    expect(isRepeatFailure({ repairCount: 1 })).toBe(true);
  });

  it('computes the reject rate over decided results', () => {
    expect(rejectRatePercent([])).toBe(0);
    expect(
      rejectRatePercent([
        { result: NdtResult.Accepted },
        { result: NdtResult.Rejected },
        { result: NdtResult.Pending },
      ]),
    ).toBe(50);
  });

  it('closes only open NCRs', () => {
    expect(canCloseNcr({ status: NcrStatus.Open }).allowed).toBe(true);
    expect(canCloseNcr({ status: NcrStatus.Closed }).allowed).toBe(false);
  });
});

describe('dispatch and surface rules', () => {
  it('ships only packed spools', () => {
    expect(canShipSpool({ status: SpoolStatus.Packed }).allowed).toBe(true);
    expect(canShipSpool({ status: SpoolStatus.FinalQc }).allowed).toBe(false);
  });

  it('moves shipments forward until delivered', () => {
    expect(nextShipmentStatus(ShipmentStatus.Planned)).toBe(ShipmentStatus.Loaded);
    expect(nextShipmentStatus(ShipmentStatus.Delivered)).toBeUndefined();
    expect(canAdvanceShipment(ShipmentStatus.Delivered).allowed).toBe(false);
  });

  it('updates surface only at the surface stage', () => {
    expect(
      canUpdateSurface({ status: SpoolStatus.SurfaceTreatment }, SurfaceStatus.Completed).allowed,
    ).toBe(true);
    expect(
      canUpdateSurface({ status: SpoolStatus.Welding }, SurfaceStatus.InProgress).allowed,
    ).toBe(false);
  });
});

describe('canChangeSurfaceRecord', () => {
  const record = { status: SurfaceStatus.InProgress, specifiedDftMicrons: 250 };

  it('blocks changes to a completed record', () => {
    expect(canChangeSurfaceRecord({ ...record, status: SurfaceStatus.Completed }).allowed).toBe(
      false,
    );
  });

  it('blocks completion when the DFT is below the specification', () => {
    expect(
      canChangeSurfaceRecord(record, { status: SurfaceStatus.Completed, dftMicrons: 200 }).allowed,
    ).toBe(false);
    expect(canChangeSurfaceRecord(record, { status: SurfaceStatus.Completed }).allowed).toBe(false);
  });

  it('allows completion when the DFT meets the specification', () => {
    expect(
      canChangeSurfaceRecord(record, { status: SurfaceStatus.Completed, dftMicrons: 260 }).allowed,
    ).toBe(true);
    expect(canChangeSurfaceRecord(record, { status: SurfaceStatus.InProgress }).allowed).toBe(true);
  });
});
