import {
  IMPORT_DEFAULTS,
  MATERIAL_FORM_ALIASES,
  MATERIAL_GRADE_ALIASES,
  MATERIAL_UNIT_ALIASES,
  MaterialImportKey,
} from '../../constants/import.constants';
import {
  MATERIAL_FORM_LABELS,
  MATERIAL_GRADE_LABELS,
  MATERIAL_LOCATIONS,
  PIPE_SCHEDULES,
} from '../../constants/material.constants';
import { MESSAGES } from '../../constants/messages.constants';
import { HEAT_NO_REGEX, TEXT_LIMITS } from '../../constants/validation.constants';
import { ImportRowStatus } from '../../enums/import.enum';
import { MaterialForm, MaterialUnit } from '../../enums/material.enums';
import { ImportInput, ImportRowResult } from '../../models/import.model';
import { HeatKey, ReceiveMaterialDto } from '../../models/material.model';
import { Project } from '../../models/project.model';
import {
  isBlankRow,
  matchAlias,
  matchOption,
  matchSchedule,
  normalizeCode,
  RowReader,
} from './import-cells';
import { rowProject } from './project-lookup';

const F = MESSAGES.import.materialFields;
const E = MESSAGES.import.errors;
const REFERENCE_MAX_LENGTH = 30;
const SIZE = { min: 0.5, max: 48 } as const;
const QUANTITY = { min: 1, max: 100_000 } as const;

export interface MaterialImportContext {
  readonly projects: readonly Project[];
  /** Heat numbers already registered, per project. */
  readonly existingHeats: readonly HeatKey[];
}

const heatKey = (projectId: string, heatNo: string) => `${projectId}|${heatNo.toUpperCase()}`;

/** Checks every row of a material receiving list and turns valid ones into receive payloads. */
export function validateMaterialImport(
  input: ImportInput<MaterialImportKey>,
  context: MaterialImportContext,
): ImportRowResult<ReceiveMaterialDto>[] {
  const existing = new Set(context.existingHeats.map((h) => heatKey(h.projectId, h.heatNo)));
  const chosen = context.projects.find((p) => p.id === input.choice);
  const firstRowByHeat = new Map<string, number>();
  const results: ImportRowResult<ReceiveMaterialDto>[] = [];

  input.rows.forEach((row, index) => {
    if (isBlankRow(row)) {
      return;
    }
    const rowNumber = input.firstRowNumber + index;
    const r = new RowReader(row, input.mapping, F);

    const heatNo = r.text('heatNo', { required: true })?.toUpperCase();
    if (heatNo && !HEAT_NO_REGEX.test(heatNo)) {
      r.fail(E.badFormat(F.heatNo, heatNo));
    }
    const project = rowProject(r, 'project', context.projects, chosen);
    const grade = r.resolve('grade', (t) => matchAlias(t, MATERIAL_GRADE_ALIASES, normalizeCode), {
      required: true,
    });
    const form = r.resolve('form', (t) => matchAlias(t, MATERIAL_FORM_ALIASES), { required: true });
    const sizeInch = r.number('sizeInch', { required: true, ...SIZE });
    const schedule = r.resolve('schedule', (t) => matchSchedule(t, PIPE_SCHEDULES), {
      required: true,
    });
    const unit =
      r.resolve('unit', (t) => matchAlias(t, MATERIAL_UNIT_ALIASES)) ??
      (form === MaterialForm.Pipe ? MaterialUnit.Metre : MaterialUnit.Piece);
    const quantity = r.number('quantity', {
      required: true,
      ...QUANTITY,
      integer: unit === MaterialUnit.Piece,
    });
    const supplier = r.text('supplier', { required: true, maxLength: TEXT_LIMITS.shortText });
    const poNumber = r.text('poNumber', { required: true, maxLength: REFERENCE_MAX_LENGTH });
    const mtcNo = r.text('mtcNo', { maxLength: REFERENCE_MAX_LENGTH });
    const location =
      r.resolve('location', (t) => matchOption(t, MATERIAL_LOCATIONS)) ?? IMPORT_DEFAULTS.location;
    const remarks = r.text('remarks', { maxLength: TEXT_LIMITS.longText });

    if (heatNo && project) {
      const key = heatKey(project.id, heatNo);
      const firstRow = firstRowByHeat.get(key);
      if (firstRow !== undefined) {
        r.fail(E.duplicateInFile(heatNo, firstRow));
      } else {
        firstRowByHeat.set(key, rowNumber);
      }
      if (existing.has(key)) {
        r.fail(E.alreadyExists(heatNo));
      }
    }

    const summary = [
      project?.code,
      grade ? MATERIAL_GRADE_LABELS[grade] : undefined,
      form ? MATERIAL_FORM_LABELS[form] : undefined,
      sizeInch !== undefined ? `${sizeInch}"` : undefined,
    ]
      .filter(Boolean)
      .join(' · ');

    const complete =
      heatNo &&
      project &&
      grade &&
      form &&
      sizeInch !== undefined &&
      schedule &&
      quantity !== undefined &&
      supplier &&
      poNumber;

    results.push({
      rowNumber,
      key: heatNo ?? '',
      summary,
      status: r.errors.length || !complete ? ImportRowStatus.Error : ImportRowStatus.Ready,
      problems: r.errors.join(' '),
      value:
        complete && !r.errors.length
          ? {
              heatNo,
              projectId: project.id,
              grade,
              form,
              sizeInch,
              schedule,
              quantity,
              unit,
              supplier,
              poNumber,
              mtcNo,
              location,
              remarks,
            }
          : undefined,
    });
  });
  return results;
}
