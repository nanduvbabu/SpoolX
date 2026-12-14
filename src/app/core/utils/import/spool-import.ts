import {
  IMPORT_DEFAULTS,
  MATERIAL_GRADE_ALIASES,
  SpoolImportKey,
} from '../../constants/import.constants';
import {
  FABRICATION_BAYS,
  MATERIAL_GRADE_LABELS,
  NDT_PERCENT_OPTIONS,
  PIPE_SCHEDULES,
} from '../../constants/material.constants';
import { MESSAGES } from '../../constants/messages.constants';
import { LINE_NO_REGEX, SPOOL_LIMITS, SPOOL_NO_REGEX } from '../../constants/validation.constants';
import { ImportRowStatus } from '../../enums/import.enum';
import { ImportInput, ImportRowResult } from '../../models/import.model';
import { Project } from '../../models/project.model';
import { CreateSpoolDto } from '../../models/spool.model';
import {
  isBlankRow,
  matchAlias,
  matchOption,
  matchSchedule,
  normalizeCode,
  RowReader,
} from './import-cells';
import { rowProject } from './project-lookup';

const F = MESSAGES.import.spoolFields;
const E = MESSAGES.import.errors;
const L = SPOOL_LIMITS;

export interface SpoolImportContext {
  readonly projects: readonly Project[];
  /** Spool numbers already registered, in any case. */
  readonly existingSpoolNos: readonly string[];
}

function readNdtPercent(reader: RowReader<SpoolImportKey>): number | undefined {
  const raw = reader.cell('ndtPercent');
  // A cell formatted as a percentage holds 0.1 for 10%.
  const percent =
    typeof raw === 'number' && raw > 0 && raw < 1
      ? Math.round(raw * 100)
      : reader.number('ndtPercent', { min: 0, max: 100 });
  const value = percent ?? IMPORT_DEFAULTS.ndtPercent;
  const allowed: readonly number[] = NDT_PERCENT_OPTIONS;
  if (!allowed.includes(value)) {
    reader.fail(E.notAllowed(F.ndtPercent, `${value}%`, allowed.map((p) => `${p}%`).join(', ')));
    return undefined;
  }
  return value;
}

/** Checks every row of a spool list and turns the valid ones into create payloads. */
export function validateSpoolImport(
  input: ImportInput<SpoolImportKey>,
  context: SpoolImportContext,
): ImportRowResult<CreateSpoolDto>[] {
  const existing = new Set(context.existingSpoolNos.map((no) => no.toUpperCase()));
  const chosen = context.projects.find((p) => p.id === input.choice);
  const firstRowBySpoolNo = new Map<string, number>();
  const results: ImportRowResult<CreateSpoolDto>[] = [];

  input.rows.forEach((row, index) => {
    if (isBlankRow(row)) {
      return;
    }
    const rowNumber = input.firstRowNumber + index;
    const r = new RowReader(row, input.mapping, F);

    const spoolNo = r.text('spoolNo', { required: true, maxLength: L.spoolNoMaxLength });
    if (spoolNo && !SPOOL_NO_REGEX.test(spoolNo)) {
      r.fail(E.badFormat(F.spoolNo, spoolNo));
    }
    const project = rowProject(r, 'project', context.projects, chosen);
    const lineNo = r.text('lineNo', { required: true, maxLength: L.lineNoMaxLength });
    if (lineNo && !LINE_NO_REGEX.test(lineNo)) {
      r.fail(E.badFormat(F.lineNo, lineNo));
    }
    const isoDrawingNo = r.text('isoDrawingNo', {
      required: true,
      maxLength: L.isoDrawingMaxLength,
    });
    const revision =
      r.text('revision', { maxLength: L.revisionMaxLength }) ?? IMPORT_DEFAULTS.revision;
    const sizeInch = r.number('sizeInch', {
      required: true,
      min: L.sizeInchMin,
      max: L.sizeInchMax,
    });
    const schedule = r.resolve('schedule', (t) => matchSchedule(t, PIPE_SCHEDULES), {
      required: true,
    });
    const material = r.resolve(
      'material',
      (t) => matchAlias(t, MATERIAL_GRADE_ALIASES, normalizeCode),
      { required: true },
    );
    const weightKg = r.number('weightKg', {
      required: true,
      min: L.weightKgMin,
      max: L.weightKgMax,
    });
    const jointCount = r.number('jointCount', {
      required: true,
      min: L.jointCountMin,
      max: L.jointCountMax,
      integer: true,
    });
    const ndtPercent = readNdtPercent(r);
    const bay = r.resolve('bay', (t) => matchOption(t, FABRICATION_BAYS)) ?? IMPORT_DEFAULTS.bay;
    const requiredDate = r.date('requiredDate') ?? project?.dueDate;
    const remarks = r.text('remarks', { maxLength: L.remarksMaxLength });

    if (spoolNo) {
      const key = spoolNo.toUpperCase();
      const firstRow = firstRowBySpoolNo.get(key);
      if (firstRow !== undefined) {
        r.fail(E.duplicateInFile(spoolNo, firstRow));
      } else {
        firstRowBySpoolNo.set(key, rowNumber);
      }
      if (existing.has(key)) {
        r.fail(E.alreadyExists(spoolNo));
      }
    }

    const summary = [
      project?.code,
      lineNo,
      material ? MATERIAL_GRADE_LABELS[material] : undefined,
      sizeInch !== undefined ? `${sizeInch}"` : undefined,
    ]
      .filter(Boolean)
      .join(' · ');

    const complete =
      spoolNo &&
      project &&
      lineNo &&
      isoDrawingNo &&
      sizeInch !== undefined &&
      schedule &&
      material &&
      weightKg !== undefined &&
      jointCount !== undefined &&
      ndtPercent !== undefined &&
      requiredDate;

    results.push({
      rowNumber,
      key: spoolNo ?? '',
      summary,
      status: r.errors.length || !complete ? ImportRowStatus.Error : ImportRowStatus.Ready,
      problems: r.errors.join(' '),
      value:
        complete && !r.errors.length
          ? {
              spoolNo,
              projectId: project.id,
              lineNo,
              isoDrawingNo,
              revision,
              sizeInch,
              schedule,
              material,
              weightKg,
              jointCount,
              ndtPercent,
              bay,
              requiredDate,
              remarks,
            }
          : undefined,
    });
  });
  return results;
}
