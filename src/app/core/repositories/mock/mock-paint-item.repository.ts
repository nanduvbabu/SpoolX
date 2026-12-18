import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import {
  PAINT_STAGE_CONFIG,
  PAINT_STAGE_FLOW,
  PAINT_STEP_CONFIG,
} from '../../constants/paint.constants';
import { PaintItemType, PaintResult, PaintStage, PaintStep } from '../../enums/paint.enums';
import { ListQuery, Page } from '../../models/common.model';
import {
  PaintActivity,
  PaintDelivery,
  PaintItem,
  PaintItemDetail,
  PaintItemFilter,
  PaintItemKey,
  PaintItemQuery,
  PaintItemRow,
  PaintStepOutcome,
  PaintStepRecord,
  PaintSummary,
  PaintTypeTotals,
  ReceivePaintItemDto,
  RecordPaintStepDto,
} from '../../models/paint.model';
import { generateId } from '../../utils/id.utils';
import { applyListQuery } from '../../utils/list-query.utils';
import {
  canRecordPaintStep,
  failedChecks,
  nextPaintStep,
  paintStepChecks,
  paintStepNeedsSystem,
  paintTotals,
  dewPointC,
} from '../../utils/rules/paint.rules';
import { PaintItemRepository, PaintWaitingFilter } from '../paint-item.repository';
import { withLatency } from './mock-latency';
import { assertRule, audit, fail, MOCK_ACTOR, MockDb, now } from './mock-db';

const DELIVERIES_SHOWN = 8;
const ACTIVITY_SHOWN = 8;
const MARKS_SHOWN = 4;

type SortableRow = PaintItemRow & { readonly stageOrder: number };

@Injectable()
export class MockPaintItemRepository extends PaintItemRepository {
  private readonly db = inject(MockDb);

  list(query: PaintItemQuery): Observable<Page<PaintItemRow>> {
    return withLatency(() => {
      // Stages sort in shop order, not alphabetically.
      const sorted: ListQuery<PaintItemFilter> =
        query.sort?.field === 'stage'
          ? { ...query, sort: { ...query.sort, field: 'stageOrder' } }
          : query;
      const rows: SortableRow[] = this.db.paintItems.map((item) => ({
        ...this.toRow(item),
        stageOrder: PAINT_STAGE_CONFIG[item.stage].order,
      }));
      return applyListQuery(rows, sorted, [
        'markNo',
        'description',
        'deliveryNoteNo',
        'receivedFrom',
      ]);
    });
  }

  getDetail(id: string): Observable<PaintItemDetail> {
    return withLatency(() => {
      const item = this.find(id);
      const system =
        this.db.paintSystems.find((s) => s.id === item.paintSystemId) ??
        fail('NOT_FOUND', MESSAGES.paint.systemNotFound);
      return {
        item,
        system,
        project: this.db.projects.find((p) => p.id === item.projectId),
        records: this.db.paintRecords
          .filter((r) => r.itemId === id)
          .sort((a, b) => a.doneOn.localeCompare(b.doneOn)),
      };
    });
  }

  listWaiting(step: PaintStep, filter: PaintWaitingFilter): Observable<readonly PaintItemRow[]> {
    return withLatency(() =>
      this.db.paintItems
        .map((item) => this.toRow(item))
        .filter(
          (row) =>
            row.nextStep === step &&
            (!filter.projectId || row.projectId === filter.projectId) &&
            (!filter.paintSystemId || row.paintSystemId === filter.paintSystemId),
        )
        .sort(
          (a, b) =>
            a.receivedOn.localeCompare(b.receivedOn) ||
            a.markNo.localeCompare(b.markNo, undefined, { numeric: true }),
        ),
    );
  }

  listItemKeys(): Observable<readonly PaintItemKey[]> {
    return withLatency(() =>
      this.db.paintItems.map(({ markNo, projectId }) => ({ markNo, projectId })),
    );
  }

  listFabricators(): Observable<readonly string[]> {
    return withLatency(() =>
      [...new Set(this.db.paintItems.map((i) => i.receivedFrom))].sort((a, b) =>
        a.localeCompare(b),
      ),
    );
  }

  receiveMany(dtos: readonly ReceivePaintItemDto[]): Observable<number> {
    return withLatency(() => {
      const seen = new Set<string>();
      for (const dto of dtos) {
        const mark = dto.markNo.toUpperCase();
        const key = `${dto.projectId}|${mark}`;
        if (seen.has(key)) {
          fail('CONFLICT', MESSAGES.paint.duplicateMarkInDelivery(dto.markNo));
        }
        seen.add(key);
        if (
          this.db.paintItems.some(
            (i) => i.projectId === dto.projectId && i.markNo.toUpperCase() === mark,
          )
        ) {
          fail('CONFLICT', MESSAGES.paint.duplicateMark(dto.markNo));
        }
        if (!this.db.paintSystems.some((s) => s.id === dto.paintSystemId)) {
          fail('NOT_FOUND', MESSAGES.paint.systemNotFound);
        }
      }
      const added: PaintItem[] = dtos.map((dto) => ({
        ...dto,
        ...audit(),
        stage: PaintStage.Received,
      }));
      this.db.paintItems = [...added, ...this.db.paintItems];
      return added.length;
    });
  }

  recordStep(dto: RecordPaintStepDto): Observable<PaintStepOutcome> {
    return withLatency(() => {
      const { itemIds, step, doneOn, inspector, remarks, ...readings } = dto;
      const items = itemIds.map((id) => this.find(id));
      assertRule(canRecordPaintStep(items, step, this.db.paintSystems, doneOn, new Date()));
      const system = paintStepNeedsSystem(step)
        ? this.db.paintSystems.find((s) => s.id === items[0]?.paintSystemId)
        : undefined;
      const failures = system ? failedChecks(paintStepChecks(step, readings, system)) : [];
      const result = failures.length ? PaintResult.Rejected : PaintResult.Accepted;
      const batchId = generateId();
      const recordedAt = now();
      const dewPoint = readings.conditions
        ? dewPointC(readings.conditions.airTempC, readings.conditions.relativeHumidity)
        : undefined;

      this.db.paintRecords.push(
        ...items.map<PaintStepRecord>((item) => ({
          ...readings,
          id: generateId(),
          itemId: item.id,
          batchId,
          step,
          doneOn,
          inspector,
          result,
          failures,
          dewPointC: dewPoint,
          remarks,
          recordedBy: MOCK_ACTOR,
          recordedAt,
        })),
      );
      const ids = new Set(itemIds);
      this.db.paintItems = this.db.paintItems.map((item) =>
        !ids.has(item.id)
          ? item
          : result === PaintResult.Accepted
            ? {
                ...item,
                stage: PAINT_STEP_CONFIG[step].doneStage,
                reworkStep: undefined,
                updatedAt: recordedAt,
              }
            : { ...item, reworkStep: step, updatedAt: recordedAt },
      );
      return { result, count: items.length, failures };
    });
  }

  summary(projectId?: string): Observable<PaintSummary> {
    return withLatency(() => {
      const items = this.db.paintItems.filter((i) => !projectId || i.projectId === projectId);
      const at = (...stages: PaintStage[]) => items.filter((i) => stages.includes(i.stage));
      const shopStages = PAINT_STAGE_FLOW.filter(
        (s) => s !== PaintStage.Packed && s !== PaintStage.Dispatched,
      );
      return {
        received: paintTotals(items),
        inShop: paintTotals(at(...shopStages)),
        ready: paintTotals(at(PaintStage.Packed)),
        dispatched: paintTotals(at(PaintStage.Dispatched)),
        rework: items.filter((i) => i.reworkStep).length,
        byStage: PAINT_STAGE_FLOW.map((stage) => ({ stage, ...paintTotals(at(stage)) })),
        byType: this.byType(items),
        deliveries: this.deliveries(items),
        activity: this.activity(items),
      };
    });
  }

  private byType(items: readonly PaintItem[]): PaintTypeTotals[] {
    return Object.values(PaintItemType).flatMap((type) => {
      const ofType = items.filter((i) => i.type === type);
      if (!ofType.length) {
        return [];
      }
      const totals = paintTotals(ofType);
      const pieces = (stage: (s: PaintStage) => boolean) =>
        ofType.filter((i) => stage(i.stage)).reduce((sum, i) => sum + i.quantity, 0);
      return [
        {
          id: type,
          type,
          pieces: totals.pieces,
          weightKg: totals.weightKg,
          areaM2: totals.areaM2,
          inShop: pieces((s) => s !== PaintStage.Packed && s !== PaintStage.Dispatched),
          dispatched: pieces((s) => s === PaintStage.Dispatched),
        },
      ];
    });
  }

  private deliveries(items: readonly PaintItem[]): PaintDelivery[] {
    const groups = new Map<string, PaintItem[]>();
    for (const item of items) {
      const key = `${item.receivedFrom}|${item.deliveryNoteNo}|${item.projectId}`;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups.entries()]
      .map(([key, group]) => {
        const first = group[0];
        const totals = paintTotals(group);
        return {
          id: key,
          deliveryNoteNo: first?.deliveryNoteNo ?? '',
          receivedFrom: first?.receivedFrom ?? '',
          receivedOn: first?.receivedOn ?? '',
          projectCode: this.projectCode(first?.projectId ?? ''),
          items: totals.items,
          pieces: totals.pieces,
          weightKg: totals.weightKg,
        };
      })
      .sort((a, b) => b.receivedOn.localeCompare(a.receivedOn))
      .slice(0, DELIVERIES_SHOWN);
  }

  private activity(items: readonly PaintItem[]): PaintActivity[] {
    const marks = new Map(items.map((i) => [i.id, i.markNo]));
    const batches = new Map<string, PaintStepRecord[]>();
    for (const record of this.db.paintRecords) {
      if (marks.has(record.itemId)) {
        batches.set(record.batchId, [...(batches.get(record.batchId) ?? []), record]);
      }
    }
    return [...batches.entries()]
      .flatMap(([id, records]) => {
        const first = records[0];
        return first
          ? [
              {
                id,
                step: first.step,
                result: first.result,
                doneOn: first.doneOn,
                inspector: first.inspector,
                items: records.length,
                marks: records.slice(0, MARKS_SHOWN).map((r) => marks.get(r.itemId) ?? ''),
              },
            ]
          : [];
      })
      .sort((a, b) => b.doneOn.localeCompare(a.doneOn))
      .slice(0, ACTIVITY_SHOWN);
  }

  private toRow(item: PaintItem): PaintItemRow {
    const system = this.db.paintSystems.find((s) => s.id === item.paintSystemId);
    return {
      ...item,
      projectCode: this.projectCode(item.projectId),
      systemCode: system?.code ?? '',
      nextStep: system ? nextPaintStep(item.stage, system) : undefined,
    };
  }

  private projectCode(projectId: string): string {
    return this.db.projects.find((p) => p.id === projectId)?.code ?? '';
  }

  private find(id: string): PaintItem {
    return (
      this.db.paintItems.find((i) => i.id === id) ?? fail('NOT_FOUND', MESSAGES.paint.notFound)
    );
  }
}
