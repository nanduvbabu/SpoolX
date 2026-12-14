import { MESSAGES } from '../../constants/messages.constants';
import { ShipmentStatus } from '../../enums/shipment-status.enum';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { RuleResult } from '../../models/common.model';
import { Spool } from '../../models/spool.model';
import { SurfaceRecord, UpdateSurfaceDto } from '../../models/surface.model';
import { SurfaceStatus } from '../../enums/surface.enums';

/** Rule 6: only released (packed) spools go on a shipment. */
export function canShipSpool(spool: Pick<Spool, 'status'>): RuleResult {
  return spool.status === SpoolStatus.Packed
    ? { allowed: true }
    : { allowed: false, reason: MESSAGES.rules.shipmentOnlyPacked };
}

export function nextShipmentStatus(status: ShipmentStatus): ShipmentStatus | undefined {
  const flow = [
    ShipmentStatus.Planned,
    ShipmentStatus.Loaded,
    ShipmentStatus.Dispatched,
    ShipmentStatus.Delivered,
  ];
  return flow[flow.indexOf(status) + 1];
}

export function canAdvanceShipment(status: ShipmentStatus): RuleResult {
  return nextShipmentStatus(status)
    ? { allowed: true }
    : { allowed: false, reason: MESSAGES.rules.shipmentFinal };
}

export function canUpdateSurface(spool: Pick<Spool, 'status'>, next: SurfaceStatus): RuleResult {
  if (next === SurfaceStatus.Queued || spool.status === SpoolStatus.SurfaceTreatment) {
    return { allowed: true };
  }
  return { allowed: false, reason: MESSAGES.rules.surfaceNotReady };
}

/** Completed records are final, and completing needs a DFT that meets the specification. */
export function canChangeSurfaceRecord(
  record: Pick<SurfaceRecord, 'status' | 'specifiedDftMicrons'>,
  dto?: Pick<UpdateSurfaceDto, 'status' | 'dftMicrons'>,
): RuleResult {
  if (record.status === SurfaceStatus.Completed) {
    return { allowed: false, reason: MESSAGES.rules.surfaceCompleted };
  }
  if (
    dto?.status === SurfaceStatus.Completed &&
    (dto.dftMicrons ?? 0) < record.specifiedDftMicrons
  ) {
    return { allowed: false, reason: MESSAGES.surface.dftLow(record.specifiedDftMicrons) };
  }
  return { allowed: true };
}
