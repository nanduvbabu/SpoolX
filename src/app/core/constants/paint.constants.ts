import {
  PackingMethod,
  PaintItemType,
  PaintResult,
  PaintStage,
  PaintStep,
  SurfacePrepGrade,
} from '../enums/paint.enums';
import { Permission } from '../enums/permission.enum';
import { StatusConfig } from '../models/common.model';

export const PAINT_STAGE_CONFIG: Readonly<Record<PaintStage, StatusConfig>> = {
  [PaintStage.Received]: {
    label: 'Received',
    colorToken: 'neutral',
    icon: 'move_to_inbox',
    order: 0,
  },
  [PaintStage.Blasted]: { label: 'Blasted', colorToken: 'info', icon: 'grain', order: 1 },
  [PaintStage.Primed]: { label: 'Primed', colorToken: 'info', icon: 'format_paint', order: 2 },
  [PaintStage.IntermediateCoated]: {
    label: 'Intermediate coat',
    colorToken: 'info',
    icon: 'format_paint',
    order: 3,
  },
  [PaintStage.FinalCoated]: {
    label: 'Final coat',
    colorToken: 'info',
    icon: 'imagesearch_roller',
    order: 4,
  },
  [PaintStage.Packed]: { label: 'Packed', colorToken: 'success', icon: 'package_2', order: 5 },
  [PaintStage.Dispatched]: {
    label: 'Dispatched',
    colorToken: 'success',
    icon: 'local_shipping',
    order: 6,
  },
};

export interface PaintStepConfig {
  readonly label: string;
  readonly icon: string;
  /** Stage an item reaches when the step is accepted. */
  readonly doneStage: PaintStage;
  /** Needed to record the step. */
  readonly permission: Permission;
  /** Readings are checked against the paint system. */
  readonly checked: boolean;
}

export const PAINT_STEP_CONFIG: Readonly<Record<PaintStep, PaintStepConfig>> = {
  [PaintStep.Blasting]: {
    label: 'Blasting',
    icon: 'grain',
    doneStage: PaintStage.Blasted,
    permission: Permission.PaintRecord,
    checked: true,
  },
  [PaintStep.Primer]: {
    label: 'Primer',
    icon: 'format_paint',
    doneStage: PaintStage.Primed,
    permission: Permission.PaintRecord,
    checked: true,
  },
  [PaintStep.Intermediate]: {
    label: 'Intermediate coat',
    icon: 'format_paint',
    doneStage: PaintStage.IntermediateCoated,
    permission: Permission.PaintRecord,
    checked: true,
  },
  [PaintStep.Final]: {
    label: 'Final coat',
    icon: 'imagesearch_roller',
    doneStage: PaintStage.FinalCoated,
    permission: Permission.PaintRecord,
    checked: true,
  },
  [PaintStep.Preservation]: {
    label: 'Packing',
    icon: 'package_2',
    doneStage: PaintStage.Packed,
    permission: Permission.PaintRecord,
    checked: false,
  },
  [PaintStep.Dispatch]: {
    label: 'Dispatch',
    icon: 'local_shipping',
    doneStage: PaintStage.Dispatched,
    permission: Permission.PaintDispatch,
    checked: false,
  },
};

/** Every step in shop order. A system without an intermediate coat skips that step. */
export const PAINT_STEP_FLOW: readonly PaintStep[] = [
  PaintStep.Blasting,
  PaintStep.Primer,
  PaintStep.Intermediate,
  PaintStep.Final,
  PaintStep.Preservation,
  PaintStep.Dispatch,
];

export const PAINT_STAGE_FLOW: readonly PaintStage[] = [
  PaintStage.Received,
  PaintStage.Blasted,
  PaintStage.Primed,
  PaintStage.IntermediateCoated,
  PaintStage.FinalCoated,
  PaintStage.Packed,
  PaintStage.Dispatched,
];

export const PAINT_RESULT_CONFIG: Readonly<Record<PaintResult, StatusConfig>> = {
  [PaintResult.Accepted]: {
    label: 'Accepted',
    colorToken: 'success',
    icon: 'check_circle',
    order: 0,
  },
  [PaintResult.Rejected]: { label: 'Rejected', colorToken: 'danger', icon: 'cancel', order: 1 },
};

export const PAINT_ITEM_TYPE_LABELS: Readonly<Record<PaintItemType, string>> = {
  [PaintItemType.Spool]: 'Spool',
  [PaintItemType.Structure]: 'Structure',
  [PaintItemType.Box]: 'Box',
  [PaintItemType.Support]: 'Pipe support',
  [PaintItemType.Plate]: 'Plate',
  [PaintItemType.Other]: 'Other',
};

export const SURFACE_PREP_LABELS: Readonly<Record<SurfacePrepGrade, string>> = {
  [SurfacePrepGrade.St2]: 'St 2',
  [SurfacePrepGrade.St3]: 'St 3',
  [SurfacePrepGrade.Sa1]: 'Sa 1',
  [SurfacePrepGrade.Sa2]: 'Sa 2',
  [SurfacePrepGrade.Sa2Half]: 'Sa 2½',
  [SurfacePrepGrade.Sa3]: 'Sa 3',
};

/** Cleanliness from lowest to highest: a grade meets any requirement at or below it. */
export const SURFACE_PREP_ORDER: readonly SurfacePrepGrade[] = [
  SurfacePrepGrade.St2,
  SurfacePrepGrade.St3,
  SurfacePrepGrade.Sa1,
  SurfacePrepGrade.Sa2,
  SurfacePrepGrade.Sa2Half,
  SurfacePrepGrade.Sa3,
];

export const PACKING_LABELS: Readonly<Record<PackingMethod, string>> = {
  [PackingMethod.ShrinkWrap]: 'Shrink wrapped',
  [PackingMethod.EndCaps]: 'End caps and flange covers',
  [PackingMethod.WoodenCrate]: 'Wooden crate',
  [PackingMethod.Pallet]: 'On pallet',
  [PackingMethod.Bundled]: 'Bundled and strapped',
  [PackingMethod.Loose]: 'Loose, with dunnage',
};

/** QC limits for blasting and painting. */
export const PAINT_QC_LIMITS = {
  /** No blasting or painting above this relative humidity. */
  maxRelativeHumidity: 85,
  /** The steel must be at least this much warmer than the dew point. */
  minDewPointMarginC: 3,
  /** No single DFT reading may be below this share of the specified minimum. */
  lowestReadingRatio: 0.8,
} as const;

export const PAINT_LIMITS = {
  markNoMaxLength: 40,
  descriptionMaxLength: 120,
  deliveryNoteMaxLength: 30,
  partyMaxLength: 60,
  quantityMax: 10_000,
  weightKgMax: 200_000,
  areaM2Max: 20_000,
  tempCMin: -10,
  tempCMax: 80,
  dftMicronsMax: 3000,
  profileMicronsMax: 200,
  systemCodeMaxLength: 12,
  linesMax: 200,
} as const;

/** Mark numbers, piece marks and delivery notes: letters, digits and - / . _ */
export const PAINT_MARK_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-/._ ]*$/;
