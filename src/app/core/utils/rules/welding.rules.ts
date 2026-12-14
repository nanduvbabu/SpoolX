import { differenceInCalendarDays, parseISO } from 'date-fns';
import { MESSAGES } from '../../constants/messages.constants';
import { WELDER_EXPIRY_WARNING_DAYS } from '../../constants/validation.constants';
import { MaterialGrade } from '../../enums/material-grade.enum';
import { WeldJointStatus } from '../../enums/weld-joint-status.enum';
import { WelderStatus } from '../../enums/welding.enums';
import { RuleResult } from '../../models/common.model';
import { WeldJoint } from '../../models/weld-joint.model';
import { Welder, Wps } from '../../models/welding.model';

const deny = (reason: string): RuleResult => ({ allowed: false, reason });

export function welderStatus(
  welder: Pick<Welder, 'expiresOn'>,
  today: Date,
  warningDays = WELDER_EXPIRY_WARNING_DAYS,
): WelderStatus {
  const daysLeft = differenceInCalendarDays(parseISO(welder.expiresOn), today);
  if (daysLeft < 0) {
    return WelderStatus.Expired;
  }
  return daysLeft <= warningDays ? WelderStatus.Expiring : WelderStatus.Valid;
}

export function daysUntilExpiry(welder: Pick<Welder, 'expiresOn'>, today: Date): number {
  return differenceInCalendarDays(parseISO(welder.expiresOn), today);
}

/** Rule 3: welder qualified for the material on the weld date. */
export function canUseWelder(
  welder: Pick<Welder, 'expiresOn' | 'qualifiedGrades' | 'active'>,
  material: MaterialGrade,
  weldDate: Date,
): RuleResult {
  if (!welder.active) {
    return deny(MESSAGES.rules.welderInactive);
  }
  if (welderStatus(welder, weldDate, 0) === WelderStatus.Expired) {
    return deny(MESSAGES.rules.welderExpired);
  }
  if (!welder.qualifiedGrades.includes(material)) {
    return deny(MESSAGES.rules.welderNotQualified);
  }
  return { allowed: true };
}

/** Rule 3: the WPS must be approved and cover the material. */
export function canUseWps(
  wps: Pick<Wps, 'grades' | 'approved'>,
  material: MaterialGrade,
): RuleResult {
  if (!wps.approved) {
    return deny(MESSAGES.rules.wpsNotApproved);
  }
  return wps.grades.includes(material) ? { allowed: true } : deny(MESSAGES.rules.wpsNotCovering);
}

/** Rule 2: no welding before fit-up is signed off. */
export function canWeldJoint(joint: Pick<WeldJoint, 'status'>): RuleResult {
  if (joint.status === WeldJointStatus.Pending) {
    return deny(MESSAGES.rules.jointNotFitUp);
  }
  if (joint.status !== WeldJointStatus.FitUpDone && joint.status !== WeldJointStatus.Rejected) {
    return deny(MESSAGES.rules.jointAlreadyWelded);
  }
  return { allowed: true };
}

export function canLogWeld(input: {
  readonly joint: Pick<WeldJoint, 'status'>;
  readonly welder: Pick<Welder, 'expiresOn' | 'qualifiedGrades' | 'active'>;
  readonly wps: Pick<Wps, 'grades' | 'approved'>;
  readonly material: MaterialGrade;
  readonly weldDate: Date;
}): RuleResult {
  for (const result of [
    canWeldJoint(input.joint),
    canUseWelder(input.welder, input.material, input.weldDate),
    canUseWps(input.wps, input.material),
  ]) {
    if (!result.allowed) {
      return result;
    }
  }
  return { allowed: true };
}
