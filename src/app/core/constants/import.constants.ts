import { ImportRowStatus } from '../enums/import.enum';
import { MaterialGrade } from '../enums/material-grade.enum';
import { MaterialForm, MaterialUnit } from '../enums/material.enums';
import { PaintItemType } from '../enums/paint.enums';
import { StatusConfig } from '../models/common.model';
import { ImportField } from '../models/import.model';
import { FABRICATION_BAYS, MATERIAL_LOCATIONS } from './material.constants';
import { MESSAGES } from './messages.constants';

export const IMPORT_LIMITS = {
  maxRows: 2000,
  maxFileSizeMb: 5,
  /** Rows searched for the column titles, for files with a title block above the table. */
  headerScanRows: 15,
} as const;

export const IMPORT_FILE_TYPES = '.xlsx,.csv';

export const IMPORT_TEMPLATE_FILES = {
  spools: 'spoolx-spool-list-template',
  materials: 'spoolx-material-receiving-template',
  paintItems: 'spoolx-paint-delivery-template',
} as const;

export const IMPORT_DEFAULTS = {
  revision: '0',
  ndtPercent: 10,
  // The general yard, until the shop assigns a bay.
  bay: FABRICATION_BAYS[4],
  location: MATERIAL_LOCATIONS[0],
} as const;

export const IMPORT_ROW_STATUS_CONFIG: Readonly<Record<ImportRowStatus, StatusConfig>> = {
  [ImportRowStatus.Ready]: {
    label: MESSAGES.import.status.ready,
    colorToken: 'success',
    icon: 'check_circle',
    order: 0,
  },
  [ImportRowStatus.Error]: {
    label: MESSAGES.import.status.error,
    colorToken: 'danger',
    icon: 'error',
    order: 1,
  },
};

export type SpoolImportKey = keyof typeof MESSAGES.import.spoolFields;
export type MaterialImportKey = keyof typeof MESSAGES.import.materialFields;
export type PaintImportKey = keyof typeof MESSAGES.import.paintFields;

const S = MESSAGES.import.spoolFields;
const M = MESSAGES.import.materialFields;
const PF = MESSAGES.import.paintFields;
const D = MESSAGES.import.defaults;

const PROJECT_ALIASES = ['project', 'project code', 'project no', 'job', 'job no'];
const SIZE_ALIASES = ['size', 'size inch', 'size in', 'nps', 'nb', 'dia', 'diameter', 'pipe size'];
const SCHEDULE_ALIASES = ['sch', 'schedule', 'wall', 'wall thickness', 'thk'];
const REMARKS_ALIASES = ['remarks', 'remark', 'notes', 'note', 'comments', 'comment'];

/** Spool list columns, in template order. */
export const SPOOL_IMPORT_FIELDS: readonly ImportField<SpoolImportKey>[] = [
  {
    key: 'spoolNo',
    label: S.spoolNo,
    required: true,
    example: 'SP-1042-01',
    aliases: ['spool', 'spool no', 'spool number', 'spool id', 'spool tag', 'spool ref'],
  },
  {
    key: 'project',
    label: S.project,
    required: false,
    example: 'P-2401',
    aliases: PROJECT_ALIASES,
  },
  {
    key: 'lineNo',
    label: S.lineNo,
    required: true,
    example: '6"-P-1042-A1A',
    aliases: ['line', 'line no', 'line number', 'line ref', 'pipeline'],
  },
  {
    key: 'isoDrawingNo',
    label: S.isoDrawingNo,
    required: true,
    example: 'ISO-P-2401-1042-01',
    aliases: [
      'iso',
      'iso no',
      'isometric',
      'iso drawing',
      'iso drawing no',
      'iso dwg',
      'iso dwg no',
      'drawing',
      'drawing no',
      'dwg',
      'dwg no',
    ],
  },
  {
    key: 'revision',
    label: S.revision,
    required: false,
    example: '0',
    defaultText: D.revision,
    aliases: ['rev', 'rev no', 'iso rev', 'dwg rev', 'drawing rev'],
  },
  { key: 'sizeInch', label: S.sizeInch, required: true, example: '6', aliases: SIZE_ALIASES },
  {
    key: 'schedule',
    label: S.schedule,
    required: true,
    example: 'SCH 40',
    aliases: SCHEDULE_ALIASES,
  },
  {
    key: 'material',
    label: S.material,
    required: true,
    example: 'A106 Gr.B',
    aliases: ['material', 'grade', 'material spec', 'spec', 'mat'],
  },
  {
    key: 'weightKg',
    label: S.weightKg,
    required: true,
    example: '245',
    aliases: ['weight', 'wt', 'wt kg', 'mass', 'spool weight'],
  },
  {
    key: 'jointCount',
    label: S.jointCount,
    required: true,
    example: '6',
    aliases: ['joint count', 'no of joints', 'welds', 'no of welds', 'weld count', 'shop welds'],
  },
  {
    key: 'ndtPercent',
    label: S.ndtPercent,
    required: false,
    example: '10',
    defaultText: D.ndtPercent,
    aliases: ['ndt', 'ndt percent', 'rt', 'rt %', 'rt percent', 'inspection %'],
  },
  {
    key: 'bay',
    label: S.bay,
    required: false,
    example: FABRICATION_BAYS[0],
    defaultText: IMPORT_DEFAULTS.bay,
    aliases: ['shop bay', 'area', 'fabrication bay'],
  },
  {
    key: 'requiredDate',
    label: S.requiredDate,
    required: false,
    example: '2027-03-31',
    defaultText: D.requiredDate,
    aliases: ['required', 'need date', 'due', 'due date', 'delivery date', 'ros', 'ros date'],
  },
  { key: 'remarks', label: S.remarks, required: false, example: '', aliases: REMARKS_ALIASES },
];

/** Material receiving list columns, in template order. */
export const MATERIAL_IMPORT_FIELDS: readonly ImportField<MaterialImportKey>[] = [
  {
    key: 'heatNo',
    label: M.heatNo,
    required: true,
    example: 'H58K2210',
    aliases: ['heat', 'heat number', 'heat nr', 'heat #', 'heat no'],
  },
  {
    key: 'project',
    label: M.project,
    required: false,
    example: 'P-2401',
    aliases: PROJECT_ALIASES,
  },
  {
    key: 'grade',
    label: M.grade,
    required: true,
    example: 'A106 Gr.B',
    aliases: ['grade', 'material', 'material spec', 'spec'],
  },
  {
    key: 'form',
    label: M.form,
    required: true,
    example: 'Pipe',
    aliases: ['item', 'form', 'description', 'type', 'component', 'item type'],
  },
  { key: 'sizeInch', label: M.sizeInch, required: true, example: '6', aliases: SIZE_ALIASES },
  {
    key: 'schedule',
    label: M.schedule,
    required: true,
    example: 'SCH 40',
    aliases: SCHEDULE_ALIASES,
  },
  {
    key: 'quantity',
    label: M.quantity,
    required: true,
    example: '24',
    aliases: ['qty', 'quantity', 'qty received', 'received qty'],
  },
  {
    key: 'unit',
    label: M.unit,
    required: false,
    example: 'm',
    defaultText: D.unit,
    aliases: ['unit', 'uom', 'units'],
  },
  {
    key: 'supplier',
    label: M.supplier,
    required: true,
    example: 'Gulf Pipe Supplies LLC',
    aliases: ['supplier', 'vendor', 'manufacturer', 'mill'],
  },
  {
    key: 'poNumber',
    label: M.poNumber,
    required: true,
    example: 'PO-ADG-24017',
    aliases: ['po', 'po no', 'po number', 'purchase order', 'order no'],
  },
  {
    key: 'mtcNo',
    label: M.mtcNo,
    required: false,
    example: 'MTC-104233',
    aliases: ['mtc', 'mtc no', 'certificate', 'cert no', 'test certificate'],
  },
  {
    key: 'location',
    label: M.location,
    required: false,
    example: MATERIAL_LOCATIONS[0],
    defaultText: IMPORT_DEFAULTS.location,
    aliases: ['location', 'store', 'rack', 'store location'],
  },
  { key: 'remarks', label: M.remarks, required: false, example: '', aliases: REMARKS_ALIASES },
];

/**
 * Ways shop files write each grade. Matching ignores case, spaces and punctuation, and an
 * ASTM, ASME or SA- prefix, so "SA-106 B" and "ASTM A106 Gr. B" both match A106 Gr.B.
 */
export const MATERIAL_GRADE_ALIASES: Readonly<Record<MaterialGrade, readonly string[]>> = {
  [MaterialGrade.A106GrB]: ['A106 Gr.B', 'A106 B', 'A106'],
  [MaterialGrade.A333Gr6]: ['A333 Gr.6', 'A333 6', 'A333'],
  [MaterialGrade.A312Tp304L]: ['A312 TP304L', 'A312 304L', 'TP304L', '304L', 'SS304L'],
  [MaterialGrade.A312Tp316L]: ['A312 TP316L', 'A312 316L', 'TP316L', '316L', 'SS316L'],
  [MaterialGrade.A335P11]: ['A335 P11', 'P11'],
  [MaterialGrade.A790Duplex]: ['A790 S31803', 'A790', 'S31803', 'UNS S31803', 'Duplex', '2205'],
};

export const MATERIAL_FORM_ALIASES: Readonly<Record<MaterialForm, readonly string[]>> = {
  [MaterialForm.Pipe]: ['Pipe', 'Seamless pipe', 'Pipe SMLS'],
  [MaterialForm.Elbow]: ['Elbow', 'Elbow 90', '90 Elbow', 'Ell', 'LR 90', 'Elbow 90°'],
  [MaterialForm.Tee]: ['Tee', 'Equal tee', 'Straight tee'],
  [MaterialForm.Reducer]: ['Reducer', 'Concentric reducer', 'Eccentric reducer'],
  [MaterialForm.Flange]: ['Flange', 'WN flange', 'Weld neck flange', 'WNRF'],
};

export const MATERIAL_UNIT_ALIASES: Readonly<Record<MaterialUnit, readonly string[]>> = {
  [MaterialUnit.Metre]: ['m', 'mtr', 'mtrs', 'metre', 'metres', 'meter', 'meters', 'lm'],
  [MaterialUnit.Piece]: ['pcs', 'pc', 'piece', 'pieces', 'nos', 'no', 'ea', 'each'],
};

/** A fabricator's delivery list or packing list, in template order. */
export const PAINT_IMPORT_FIELDS: readonly ImportField<PaintImportKey>[] = [
  {
    key: 'markNo',
    label: PF.markNo,
    required: true,
    example: 'SP-1042-01',
    aliases: [
      'mark',
      'mark no',
      'piece mark',
      'item no',
      'item',
      'tag',
      'tag no',
      'spool no',
      'spool',
      'assembly mark',
      'part no',
    ],
  },
  {
    key: 'project',
    label: PF.project,
    required: false,
    example: 'P-2401',
    aliases: PROJECT_ALIASES,
  },
  {
    key: 'type',
    label: PF.type,
    required: true,
    example: 'Spool',
    aliases: ['type', 'item type', 'category', 'kind'],
  },
  {
    key: 'description',
    label: PF.description,
    required: true,
    example: '6" spool, line 6"-P-1042-A1A',
    aliases: ['description', 'desc', 'item description', 'details', 'name'],
  },
  {
    key: 'quantity',
    label: PF.quantity,
    required: false,
    example: '1',
    defaultText: D.quantity,
    aliases: ['qty', 'quantity', 'pcs', 'nos', 'no of pcs', 'pieces'],
  },
  {
    key: 'weightKg',
    label: PF.weightKg,
    required: true,
    example: '412',
    aliases: ['weight', 'weight kg', 'wt', 'wt kg', 'total weight', 'kg', 'mass'],
  },
  {
    key: 'areaM2',
    label: PF.areaM2,
    required: false,
    example: '6.8',
    aliases: ['area', 'area m2', 'surface area', 'paint area', 'm2', 'sqm'],
  },
  {
    key: 'paintSystem',
    label: PF.paintSystem,
    required: true,
    example: 'PS-01',
    aliases: ['paint system', 'system', 'coating system', 'paint spec', 'coating spec', 'ps'],
  },
  {
    key: 'receivedFrom',
    label: PF.receivedFrom,
    required: true,
    example: 'Al Mafraq Steel Fabrication',
    aliases: ['received from', 'fabricator', 'from', 'supplier', 'vendor', 'subcontractor'],
  },
  {
    key: 'deliveryNoteNo',
    label: PF.deliveryNoteNo,
    required: true,
    example: 'DN-3381',
    aliases: ['delivery note', 'dn', 'dn no', 'delivery note no', 'do no', 'delivery no'],
  },
  {
    key: 'receivedOn',
    label: PF.receivedOn,
    required: false,
    example: '14/12/2026',
    defaultText: D.receivedOn,
    aliases: ['received on', 'received', 'date', 'receiving date', 'delivery date'],
  },
  { key: 'remarks', label: PF.remarks, required: false, example: '', aliases: REMARKS_ALIASES },
];

export const PAINT_ITEM_TYPE_ALIASES: Readonly<Record<PaintItemType, readonly string[]>> = {
  [PaintItemType.Spool]: ['Spool', 'Spools', 'Pipe spool', 'Piping'],
  [PaintItemType.Structure]: ['Structure', 'Structural', 'Steel structure', 'Str', 'Platform'],
  [PaintItemType.Box]: ['Box', 'Boxes', 'Junction box', 'Box section', 'Enclosure'],
  [PaintItemType.Support]: ['Support', 'Pipe support', 'Supports', 'Shoe', 'Clamp'],
  [PaintItemType.Plate]: ['Plate', 'Plates', 'Sheet'],
  [PaintItemType.Other]: ['Other', 'Misc', 'Miscellaneous'],
};
