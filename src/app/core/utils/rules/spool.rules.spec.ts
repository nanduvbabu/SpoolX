import { describe, expect, it } from 'vitest';
import { SpoolStatus } from '../../enums/spool-status.enum';
import {
  canAdvanceSpool,
  canDeleteSpool,
  canEditSpool,
  nextSpoolStatus,
  spoolWeldProgress,
} from './spool.rules';

describe('spool rules', () => {
  it('moves through the normal flow', () => {
    expect(nextSpoolStatus(SpoolStatus.NotStarted)).toBe(SpoolStatus.MaterialIssued);
    expect(nextSpoolStatus(SpoolStatus.Ndt)).toBe(SpoolStatus.SurfaceTreatment);
    expect(nextSpoolStatus(SpoolStatus.Packed)).toBe(SpoolStatus.Dispatched);
  });

  it('sends a repaired spool back to NDT and stops at the end', () => {
    expect(nextSpoolStatus(SpoolStatus.Repair)).toBe(SpoolStatus.Ndt);
    expect(nextSpoolStatus(SpoolStatus.Dispatched)).toBeUndefined();
    expect(nextSpoolStatus(SpoolStatus.OnHold)).toBeUndefined();
  });

  it('blocks visual inspection until every joint is welded', () => {
    const partly = { status: SpoolStatus.Welding, jointCount: 8, jointsWelded: 5 };
    expect(canAdvanceSpool(partly).allowed).toBe(false);
    expect(canAdvanceSpool(partly).reason).toBeTruthy();
    expect(canAdvanceSpool({ ...partly, jointsWelded: 8 }).allowed).toBe(true);
  });

  it('blocks spools on hold or already dispatched', () => {
    expect(
      canAdvanceSpool({ status: SpoolStatus.OnHold, jointCount: 1, jointsWelded: 0 }).allowed,
    ).toBe(false);
    expect(
      canAdvanceSpool({ status: SpoolStatus.Dispatched, jointCount: 1, jointsWelded: 1 }).allowed,
    ).toBe(false);
  });

  it('locks dispatched spools and only deletes unstarted ones', () => {
    expect(canEditSpool({ status: SpoolStatus.Dispatched }).allowed).toBe(false);
    expect(canEditSpool({ status: SpoolStatus.FitUp }).allowed).toBe(true);
    expect(canDeleteSpool({ status: SpoolStatus.NotStarted }).allowed).toBe(true);
    expect(canDeleteSpool({ status: SpoolStatus.Welding }).allowed).toBe(false);
  });

  it('computes welding progress safely', () => {
    expect(spoolWeldProgress({ jointCount: 8, jointsWelded: 2 })).toBe(25);
    expect(spoolWeldProgress({ jointCount: 0, jointsWelded: 0 })).toBe(0);
    expect(spoolWeldProgress({ jointCount: 4, jointsWelded: 9 })).toBe(100);
  });
});

describe('final QC rule', () => {
  it('blocks final QC with open NCRs', () => {
    const spool = { status: SpoolStatus.FinalQc, jointCount: 2, jointsWelded: 2 };
    expect(canAdvanceSpool(spool, { openNcrs: 1 }).allowed).toBe(false);
    expect(canAdvanceSpool(spool, { openNcrs: 0 }).allowed).toBe(true);
  });
});
