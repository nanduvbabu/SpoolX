import { MESSAGES } from '../../constants/messages.constants';
import { NcrStatus, NdtResult } from '../../enums/quality.enums';
import { RuleResult } from '../../models/common.model';
import { Ncr, NdtRecord } from '../../models/quality.model';
import { WeldJoint } from '../../models/weld-joint.model';

export function canRecordNdt(record: Pick<NdtRecord, 'result'>): RuleResult {
  return record.result === NdtResult.Pending
    ? { allowed: true }
    : { allowed: false, reason: MESSAGES.rules.ndtAlreadyRecorded };
}

/** Rule 4: a second failure on a joint that was already repaired raises an alert. */
export function isRepeatFailure(joint: Pick<WeldJoint, 'repairCount'>): boolean {
  return joint.repairCount >= 1;
}

export function canCloseNcr(ncr: Pick<Ncr, 'status'>): RuleResult {
  return ncr.status === NcrStatus.Open
    ? { allowed: true }
    : { allowed: false, reason: MESSAGES.rules.ncrAlreadyClosed };
}

/** Reject rate in percent over a set of NDT results that have a decision. */
export function rejectRatePercent(records: readonly Pick<NdtRecord, 'result'>[]): number {
  const decided = records.filter((r) => r.result !== NdtResult.Pending);
  if (!decided.length) {
    return 0;
  }
  const rejected = decided.filter((r) => r.result === NdtResult.Rejected).length;
  return Math.round((rejected / decided.length) * 1000) / 10;
}
