import { Observable } from 'rxjs';
import { PaintStep } from '../enums/paint.enums';
import { Page } from '../models/common.model';
import {
  PaintItemDetail,
  PaintItemKey,
  PaintItemQuery,
  PaintItemRow,
  PaintStepOutcome,
  PaintSummary,
  ReceivePaintItemDto,
  RecordPaintStepDto,
} from '../models/paint.model';

export interface PaintWaitingFilter {
  readonly projectId?: string;
  readonly paintSystemId?: string;
}

export abstract class PaintItemRepository {
  abstract list(query: PaintItemQuery): Observable<Page<PaintItemRow>>;
  abstract getDetail(id: string): Observable<PaintItemDetail>;
  /** Items whose next step is `step`, oldest delivery first. */
  abstract listWaiting(
    step: PaintStep,
    filter: PaintWaitingFilter,
  ): Observable<readonly PaintItemRow[]>;
  /** Every registered mark number with its project, so a delivery can flag duplicates. */
  abstract listItemKeys(): Observable<readonly PaintItemKey[]>;
  /** Fabricators that have delivered before, for suggestions. */
  abstract listFabricators(): Observable<readonly string[]>;
  /** Registers a delivery. All or nothing on duplicate mark numbers. Returns how many were added. */
  abstract receiveMany(dtos: readonly ReceivePaintItemDto[]): Observable<number>;
  /**
   * Records a step for several items. The readings are checked against the paint system:
   * accepted items move on, rejected items stay and are marked for rework.
   */
  abstract recordStep(dto: RecordPaintStepDto): Observable<PaintStepOutcome>;
  /** Totals for one project, or for all when `projectId` is empty. */
  abstract summary(projectId?: string): Observable<PaintSummary>;
}
