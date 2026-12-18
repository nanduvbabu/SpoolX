import {
  PackingMethod,
  PaintItemType,
  PaintResult,
  PaintStage,
  PaintStep,
  SurfacePrepGrade,
} from '../enums/paint.enums';
import { AuditFields, ListQuery } from './common.model';
import { Project } from './project.model';

/** One coat of a paint system and its dry film thickness range. */
export interface PaintCoat {
  readonly product: string;
  readonly dftMinMicrons: number;
  readonly dftMaxMicrons: number;
}

/** The client's specification for an item: surface preparation and the coats to apply. */
export interface PaintSystem extends AuditFields {
  readonly code: string;
  readonly name: string;
  readonly surfacePrep: SurfacePrepGrade;
  readonly profileMinMicrons: number;
  readonly profileMaxMicrons: number;
  readonly primer: PaintCoat;
  /** Systems without an intermediate coat go from primer straight to the final coat. */
  readonly intermediate?: PaintCoat;
  readonly final: PaintCoat;
  /** Final colour, for example RAL 7035. */
  readonly colour: string;
  readonly active: boolean;
}

export type SavePaintSystemDto = Omit<PaintSystem, keyof AuditFields>;

/** One line of a fabricator's delivery: a piece mark, or several identical pieces. */
export interface PaintItem extends AuditFields {
  readonly markNo: string;
  readonly projectId: string;
  readonly type: PaintItemType;
  readonly description: string;
  /** Pieces on this line. They move through the shop together. */
  readonly quantity: number;
  readonly weightKg: number;
  readonly areaM2?: number;
  readonly paintSystemId: string;
  /** The fabricator that sent the item. */
  readonly receivedFrom: string;
  /** The fabricator's delivery note. */
  readonly deliveryNoteNo: string;
  readonly receivedOn: string;
  readonly stage: PaintStage;
  /** The next step was tried and rejected; cleared when it passes. */
  readonly reworkStep?: PaintStep;
  readonly remarks?: string;
}

export interface ReceivePaintItemDto {
  readonly markNo: string;
  readonly projectId: string;
  readonly type: PaintItemType;
  readonly description: string;
  readonly quantity: number;
  readonly weightKg: number;
  readonly areaM2?: number;
  readonly paintSystemId: string;
  readonly receivedFrom: string;
  readonly deliveryNoteNo: string;
  readonly receivedOn: string;
  readonly remarks?: string;
}

/** Identifies an item: the same mark number may be used on different projects. */
export interface PaintItemKey {
  readonly markNo: string;
  readonly projectId: string;
}

/** Air and steel conditions, measured before blasting or painting. */
export interface PaintConditions {
  readonly airTempC: number;
  readonly relativeHumidity: number;
  readonly steelTempC: number;
}

/** What is measured for a step. Which fields apply depends on the step. */
export interface PaintStepReadings {
  readonly conditions?: PaintConditions;
  readonly surfacePrep?: SurfacePrepGrade;
  readonly profileMicrons?: number;
  readonly batchNo?: string;
  readonly dftAvgMicrons?: number;
  readonly dftLowestMicrons?: number;
  readonly packing?: PackingMethod;
  readonly dispatchNoteNo?: string;
  readonly vehicleNo?: string;
  readonly destination?: string;
}

export interface PaintStepRecord extends PaintStepReadings {
  readonly id: string;
  readonly itemId: string;
  /** Items recorded together share a batch. */
  readonly batchId: string;
  readonly step: PaintStep;
  readonly doneOn: string;
  readonly inspector: string;
  readonly result: PaintResult;
  /** One line per failed check, when rejected. */
  readonly failures: readonly string[];
  readonly dewPointC?: number;
  readonly remarks?: string;
  readonly recordedBy: string;
  readonly recordedAt: string;
}

export interface RecordPaintStepDto extends PaintStepReadings {
  readonly itemIds: readonly string[];
  readonly step: PaintStep;
  readonly doneOn: string;
  readonly inspector: string;
  readonly remarks?: string;
}

export interface PaintStepOutcome {
  readonly result: PaintResult;
  readonly count: number;
  readonly failures: readonly string[];
}

export interface PaintItemFilter {
  readonly projectId: string;
  readonly stage: PaintStage;
  readonly type: PaintItemType;
  readonly paintSystemId: string;
}

export type PaintItemQuery = ListQuery<PaintItemFilter>;

export interface PaintItemRow extends PaintItem {
  readonly projectCode: string;
  readonly systemCode: string;
  readonly nextStep?: PaintStep;
}

export interface PaintItemDetail {
  readonly item: PaintItem;
  readonly system: PaintSystem;
  readonly project?: Project;
  readonly records: readonly PaintStepRecord[];
}

/** Quantities of a group of items. */
export interface PaintTotals {
  readonly items: number;
  readonly pieces: number;
  readonly weightKg: number;
  readonly areaM2: number;
}

export interface PaintStageTotals extends PaintTotals {
  readonly stage: PaintStage;
}

export interface PaintTypeTotals {
  readonly id: string;
  readonly type: PaintItemType;
  readonly pieces: number;
  readonly weightKg: number;
  readonly areaM2: number;
  readonly inShop: number;
  readonly dispatched: number;
}

/** Items that arrived on one delivery note. */
export interface PaintDelivery {
  readonly id: string;
  readonly deliveryNoteNo: string;
  readonly receivedFrom: string;
  readonly receivedOn: string;
  readonly projectCode: string;
  readonly items: number;
  readonly pieces: number;
  readonly weightKg: number;
}

/** One recorded batch: a step done to several items at once. */
export interface PaintActivity {
  readonly id: string;
  readonly step: PaintStep;
  readonly result: PaintResult;
  readonly doneOn: string;
  readonly inspector: string;
  readonly items: number;
  readonly marks: readonly string[];
}

export interface PaintSummary {
  readonly received: PaintTotals;
  /** Received and not yet packed. */
  readonly inShop: PaintTotals;
  /** Packed, waiting for dispatch. */
  readonly ready: PaintTotals;
  readonly dispatched: PaintTotals;
  readonly rework: number;
  readonly byStage: readonly PaintStageTotals[];
  readonly byType: readonly PaintTypeTotals[];
  readonly deliveries: readonly PaintDelivery[];
  readonly activity: readonly PaintActivity[];
}
