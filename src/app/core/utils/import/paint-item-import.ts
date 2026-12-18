import { PAINT_ITEM_TYPE_ALIASES, PaintImportKey } from '../../constants/import.constants';
import { MESSAGES } from '../../constants/messages.constants';
import { TEXT_LIMITS } from '../../constants/validation.constants';
import {
  PAINT_ITEM_TYPE_LABELS,
  PAINT_LIMITS,
  PAINT_MARK_REGEX,
} from '../../constants/paint.constants';
import { ImportRowStatus } from '../../enums/import.enum';
import { ImportInput, ImportRowResult } from '../../models/import.model';
import { PaintItemKey, PaintSystem, ReceivePaintItemDto } from '../../models/paint.model';
import { Project } from '../../models/project.model';
import { isBlankRow, matchAlias, normalizeCode, normalizeTitle, RowReader } from './import-cells';
import { rowProject } from './project-lookup';

const F = MESSAGES.import.paintFields;
const E = MESSAGES.import.errors;
const L = PAINT_LIMITS;

export interface PaintImportContext {
  readonly projects: readonly Project[];
  readonly systems: readonly PaintSystem[];
  readonly existingItems: readonly PaintItemKey[];
  /** Date used when the file has no received date, as an ISO string. */
  readonly today: string;
}

/** Matches a paint system by its code ("PS-01", "ps01") or its full name. */
function matchSystem(text: string, systems: readonly PaintSystem[]): PaintSystem | undefined {
  const code = normalizeCode(text);
  const title = normalizeTitle(text);
  return systems.find(
    (s) => s.active && (normalizeCode(s.code) === code || normalizeTitle(s.name) === title),
  );
}

/** Checks every row of a fabricator's delivery list and turns valid rows into items. */
export function validatePaintItemImport(
  input: ImportInput<PaintImportKey>,
  context: PaintImportContext,
): ImportRowResult<ReceivePaintItemDto>[] {
  const existing = new Set(
    context.existingItems.map((k) => `${k.projectId}|${k.markNo.toUpperCase()}`),
  );
  const chosen = context.projects.find((p) => p.id === input.choice);
  const firstRowByKey = new Map<string, number>();
  const results: ImportRowResult<ReceivePaintItemDto>[] = [];

  input.rows.forEach((row, index) => {
    if (isBlankRow(row)) {
      return;
    }
    const rowNumber = input.firstRowNumber + index;
    const r = new RowReader(row, input.mapping, F);

    const markNo = r.text('markNo', { required: true, maxLength: L.markNoMaxLength });
    if (markNo && !PAINT_MARK_REGEX.test(markNo)) {
      r.fail(E.badFormat(F.markNo, markNo));
    }
    const project = rowProject(r, 'project', context.projects, chosen);
    const type = r.resolve('type', (t) => matchAlias(t, PAINT_ITEM_TYPE_ALIASES, normalizeTitle), {
      required: true,
    });
    const description = r.text('description', {
      required: true,
      maxLength: L.descriptionMaxLength,
    });
    const quantity = r.number('quantity', { min: 1, max: L.quantityMax, integer: true }) ?? 1;
    const weightKg = r.number('weightKg', { required: true, min: 0.1, max: L.weightKgMax });
    const areaM2 = r.number('areaM2', { min: 0.1, max: L.areaM2Max });
    const system = r.resolve('paintSystem', (t) => matchSystem(t, context.systems), {
      required: true,
    });
    const receivedFrom = r.text('receivedFrom', { required: true, maxLength: L.partyMaxLength });
    const deliveryNoteNo = r.text('deliveryNoteNo', {
      required: true,
      maxLength: L.deliveryNoteMaxLength,
    });
    const receivedOn = r.date('receivedOn') ?? context.today;
    const remarks = r.text('remarks', { maxLength: TEXT_LIMITS.longText });

    if (markNo && project) {
      const key = `${project.id}|${markNo.toUpperCase()}`;
      const firstRow = firstRowByKey.get(key);
      if (firstRow !== undefined) {
        r.fail(E.duplicateInFile(markNo, firstRow));
      } else {
        firstRowByKey.set(key, rowNumber);
      }
      if (existing.has(key)) {
        r.fail(E.alreadyExists(markNo));
      }
    }

    const summary = [
      project?.code,
      type ? PAINT_ITEM_TYPE_LABELS[type] : undefined,
      description,
      system?.code,
    ]
      .filter(Boolean)
      .join(' · ');

    const complete =
      markNo &&
      project &&
      type &&
      description &&
      weightKg !== undefined &&
      system &&
      receivedFrom &&
      deliveryNoteNo;

    results.push({
      rowNumber,
      key: markNo ?? '',
      summary,
      status: r.errors.length || !complete ? ImportRowStatus.Error : ImportRowStatus.Ready,
      problems: r.errors.join(' '),
      value:
        complete && !r.errors.length
          ? {
              markNo,
              projectId: project.id,
              type,
              description,
              quantity,
              weightKg,
              areaM2,
              paintSystemId: system.id,
              receivedFrom,
              deliveryNoteNo,
              receivedOn,
              remarks,
            }
          : undefined,
    });
  });
  return results;
}
