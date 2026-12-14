import { describe, expect, it } from 'vitest';
import { MaterialGrade } from '../../enums/material-grade.enum';
import { WeldJointStatus } from '../../enums/weld-joint-status.enum';
import { WelderStatus } from '../../enums/welding.enums';
import { canLogWeld, canUseWelder, canUseWps, canWeldJoint, welderStatus } from './welding.rules';

const today = new Date('2026-12-14T08:00:00Z');
const welder = {
  expiresOn: '2027-06-01T00:00:00Z',
  qualifiedGrades: [MaterialGrade.A106GrB],
  active: true,
};
const wps = { grades: [MaterialGrade.A106GrB], approved: true };

describe('welding rules', () => {
  it('derives welder status from expiry', () => {
    expect(welderStatus(welder, today)).toBe(WelderStatus.Valid);
    expect(welderStatus({ expiresOn: '2026-12-30T00:00:00Z' }, today)).toBe(WelderStatus.Expiring);
    expect(welderStatus({ expiresOn: '2026-12-01T00:00:00Z' }, today)).toBe(WelderStatus.Expired);
  });

  it('checks welder material and expiry on the weld date', () => {
    expect(canUseWelder(welder, MaterialGrade.A106GrB, today).allowed).toBe(true);
    expect(canUseWelder(welder, MaterialGrade.A312Tp316L, today).allowed).toBe(false);
    expect(
      canUseWelder({ ...welder, expiresOn: '2026-12-01T00:00:00Z' }, MaterialGrade.A106GrB, today)
        .allowed,
    ).toBe(false);
    expect(canUseWelder({ ...welder, active: false }, MaterialGrade.A106GrB, today).allowed).toBe(
      false,
    );
  });

  it('checks the WPS', () => {
    expect(canUseWps(wps, MaterialGrade.A106GrB).allowed).toBe(true);
    expect(canUseWps(wps, MaterialGrade.A790Duplex).allowed).toBe(false);
    expect(canUseWps({ ...wps, approved: false }, MaterialGrade.A106GrB).allowed).toBe(false);
  });

  it('needs fit-up before welding', () => {
    expect(canWeldJoint({ status: WeldJointStatus.Pending }).allowed).toBe(false);
    expect(canWeldJoint({ status: WeldJointStatus.Welded }).allowed).toBe(false);
    expect(canWeldJoint({ status: WeldJointStatus.FitUpDone }).allowed).toBe(true);
    expect(
      canLogWeld({
        joint: { status: WeldJointStatus.FitUpDone },
        welder,
        wps,
        material: MaterialGrade.A106GrB,
        weldDate: today,
      }).allowed,
    ).toBe(true);
  });
});
