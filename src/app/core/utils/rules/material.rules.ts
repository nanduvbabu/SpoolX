import { MESSAGES } from '../../constants/messages.constants';
import { HeatStatus } from '../../enums/material.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { RuleResult } from '../../models/common.model';
import { HeatNumber } from '../../models/material.model';
import { Spool } from '../../models/spool.model';

const deny = (reason: string): RuleResult => ({ allowed: false, reason });

export function remainingQuantity(heat: Pick<HeatNumber, 'quantity' | 'issuedQuantity'>): number {
  return Math.max(0, heat.quantity - heat.issuedQuantity);
}

/** Rule 1: material is issued only with an accepted heat number and an attached MTC. */
export function canIssueHeat(
  heat: Pick<HeatNumber, 'status' | 'mtcNo' | 'quantity' | 'issuedQuantity'>,
): RuleResult {
  if (heat.status !== HeatStatus.Accepted) {
    return deny(MESSAGES.rules.heatNotAccepted);
  }
  if (!heat.mtcNo) {
    return deny(MESSAGES.rules.heatNoMtc);
  }
  if (remainingQuantity(heat) <= 0) {
    return deny(MESSAGES.rules.heatInsufficient);
  }
  return { allowed: true };
}

export function canIssueToSpool(
  heat: Pick<HeatNumber, 'status' | 'mtcNo' | 'quantity' | 'issuedQuantity'>,
  spool: Pick<Spool, 'status'>,
  quantity: number,
): RuleResult {
  const heatCheck = canIssueHeat(heat);
  if (!heatCheck.allowed) {
    return heatCheck;
  }
  if (quantity <= 0 || quantity > remainingQuantity(heat)) {
    return deny(MESSAGES.rules.heatInsufficient);
  }
  if (spool.status !== SpoolStatus.NotStarted && spool.status !== SpoolStatus.MaterialIssued) {
    return deny(MESSAGES.rules.spoolNotWaitingMaterial);
  }
  return { allowed: true };
}
