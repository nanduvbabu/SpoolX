import { MESSAGES } from '../../constants/messages.constants';
import { SPOOL_STAGE_FLOW } from '../../constants/status.constants';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { RuleResult } from '../../models/common.model';
import { Spool } from '../../models/spool.model';

type SpoolRuleInput = Pick<Spool, 'status' | 'jointCount' | 'jointsWelded'>;

const ALLOWED: RuleResult = { allowed: true };
const deny = (reason: string): RuleResult => ({ allowed: false, reason });

/** The stage a spool moves to next, or undefined when it cannot move forward. */
export function nextSpoolStatus(status: SpoolStatus): SpoolStatus | undefined {
  switch (status) {
    case SpoolStatus.OnHold:
    case SpoolStatus.Dispatched:
      return undefined;
    case SpoolStatus.Repair:
      // A repaired joint goes back to NDT for retest.
      return SpoolStatus.Ndt;
    default: {
      const index = SPOOL_STAGE_FLOW.indexOf(status);
      return index >= 0 ? SPOOL_STAGE_FLOW[index + 1] : undefined;
    }
  }
}

export function canEditSpool(spool: Pick<Spool, 'status'>): RuleResult {
  return spool.status === SpoolStatus.Dispatched
    ? deny(MESSAGES.rules.spoolDispatchedLocked)
    : ALLOWED;
}

export function canDeleteSpool(spool: Pick<Spool, 'status'>): RuleResult {
  return spool.status === SpoolStatus.NotStarted
    ? ALLOWED
    : deny(MESSAGES.rules.spoolDeleteOnlyNotStarted);
}

export interface SpoolAdvanceContext {
  /** Open NCRs raised against this spool. */
  readonly openNcrs?: number;
}

export function canAdvanceSpool(
  spool: SpoolRuleInput,
  context: SpoolAdvanceContext = {},
): RuleResult {
  if (spool.status === SpoolStatus.OnHold) {
    return deny(MESSAGES.rules.spoolOnHold);
  }
  if (spool.status === SpoolStatus.Dispatched) {
    return deny(MESSAGES.rules.spoolAlreadyDispatched);
  }
  if (spool.status === SpoolStatus.Welding && spool.jointsWelded < spool.jointCount) {
    return deny(MESSAGES.rules.spoolWeldingIncomplete);
  }
  if (spool.status === SpoolStatus.FinalQc && (context.openNcrs ?? 0) > 0) {
    return deny(MESSAGES.rules.spoolOpenNcr);
  }
  return ALLOWED;
}

/** Welding progress in percent, 0 to 100. */
export function spoolWeldProgress(spool: Pick<Spool, 'jointCount' | 'jointsWelded'>): number {
  if (spool.jointCount <= 0) {
    return 0;
  }
  return Math.round((Math.min(spool.jointsWelded, spool.jointCount) / spool.jointCount) * 100);
}
