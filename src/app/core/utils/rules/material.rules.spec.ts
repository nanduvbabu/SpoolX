import { describe, expect, it } from 'vitest';
import { HeatStatus } from '../../enums/material.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { canIssueHeat, canIssueToSpool, remainingQuantity } from './material.rules';

const heat = { status: HeatStatus.Accepted, mtcNo: 'MTC-1', quantity: 12, issuedQuantity: 4 };

describe('material rules', () => {
  it('needs an accepted heat with an MTC', () => {
    expect(canIssueHeat(heat).allowed).toBe(true);
    expect(canIssueHeat({ ...heat, status: HeatStatus.PendingInspection }).allowed).toBe(false);
    expect(canIssueHeat({ ...heat, mtcNo: undefined }).allowed).toBe(false);
  });

  it('limits quantity and spool stage', () => {
    expect(remainingQuantity(heat)).toBe(8);
    expect(canIssueToSpool(heat, { status: SpoolStatus.NotStarted }, 9).allowed).toBe(false);
    expect(canIssueToSpool(heat, { status: SpoolStatus.NotStarted }, 8).allowed).toBe(true);
    expect(canIssueToSpool(heat, { status: SpoolStatus.Welding }, 1).allowed).toBe(false);
  });
});
