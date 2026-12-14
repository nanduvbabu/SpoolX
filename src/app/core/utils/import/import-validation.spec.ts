import { describe, expect, it } from 'vitest';
import {
  IMPORT_DEFAULTS,
  MATERIAL_IMPORT_FIELDS,
  SPOOL_IMPORT_FIELDS,
} from '../../constants/import.constants';
import { ImportRowStatus } from '../../enums/import.enum';
import { MaterialGrade } from '../../enums/material-grade.enum';
import { MaterialForm, MaterialUnit } from '../../enums/material.enums';
import { ImportCell } from '../../models/import.model';
import { Project } from '../../models/project.model';
import { autoMap } from './import-cells';
import { validateMaterialImport } from './material-import';
import { validateSpoolImport } from './spool-import';

const HABSHAN = {
  id: 'p1',
  code: 'P-2401',
  name: 'Habshan Gas Compression Train 3 Piping',
  dueDate: '2027-06-30T00:00:00.000Z',
} as Project;
const RUWAIS = {
  id: 'p2',
  code: 'P-2402',
  name: 'Ruwais Tie-ins',
  dueDate: '2027-09-30T00:00:00.000Z',
} as Project;
const projects = [HABSHAN, RUWAIS];

const SPOOL_HEADER = [
  'Spool no',
  'Project',
  'Line no',
  'ISO',
  'Rev',
  'Size',
  'Sch',
  'Grade',
  'Weight',
  'Joints',
  'NDT %',
  'Required date',
];

function spools(rows: ImportCell[][], choice = '', existingSpoolNos: string[] = []) {
  return validateSpoolImport(
    { rows, firstRowNumber: 2, mapping: autoMap(SPOOL_HEADER, SPOOL_IMPORT_FIELDS), choice },
    { projects, existingSpoolNos },
  );
}

describe('validateSpoolImport', () => {
  const good: ImportCell[] = [
    'SP-1042-01',
    'P-2401',
    '6"-P-1042-A1A',
    'ISO-1042-01',
    1,
    '6',
    '40',
    'SA-106 B',
    245,
    6,
    0.1,
    '31/03/2027',
  ];

  it('turns a complete row into a create payload', () => {
    const [result] = spools([good]);
    expect(result?.status).toBe(ImportRowStatus.Ready);
    expect(result?.rowNumber).toBe(2);
    expect(result?.value).toEqual({
      spoolNo: 'SP-1042-01',
      projectId: 'p1',
      lineNo: '6"-P-1042-A1A',
      isoDrawingNo: 'ISO-1042-01',
      revision: '1',
      sizeInch: 6,
      schedule: 'SCH 40',
      material: MaterialGrade.A106GrB,
      weightKg: 245,
      jointCount: 6,
      ndtPercent: 10,
      bay: IMPORT_DEFAULTS.bay,
      requiredDate: '2027-03-31T00:00:00.000Z',
      remarks: undefined,
    });
  });

  it('fills defaults, and takes the chosen project when the row has none', () => {
    const row = [...good];
    row[1] = '';
    row[10] = '';
    row[11] = '';
    const [result] = spools([row], 'p2');
    expect(result?.value?.projectId).toBe('p2');
    expect(result?.value?.ndtPercent).toBe(IMPORT_DEFAULTS.ndtPercent);
    expect(result?.value?.requiredDate).toBe(RUWAIS.dueDate);
  });

  it('reports every problem in a row and gives no payload', () => {
    const [result] = spools([
      ['', 'P-9999', '6"-P-1042-A1A', 'ISO-1', 0, 'six', '40', 'A105', 245, 2.5, 30, 'soon'],
    ]);
    expect(result?.status).toBe(ImportRowStatus.Error);
    expect(result?.value).toBeUndefined();
    for (const text of [
      'Spool no. is empty',
      'P-9999',
      'six',
      'A105',
      'whole number',
      '30%',
      'soon',
    ]) {
      expect(result?.problems).toContain(text);
    }
  });

  it('needs a project from the column or the file-wide choice', () => {
    const row = [...good];
    row[1] = '';
    expect(spools([row])[0]?.problems).toContain('No project');
  });

  it('flags spool numbers repeated in the file or already registered', () => {
    const results = spools([good, [...good]], '', ['sp-2000-01']);
    expect(results[1]?.problems).toContain('also in row 2');
    const [existing] = spools([['SP-2000-01', ...good.slice(1)]], '', ['sp-2000-01']);
    expect(existing?.problems).toContain('already exists');
  });

  it('skips blank rows but keeps Excel row numbers', () => {
    const results = spools([good, ['', null, ''], ['SP-1042-02', ...good.slice(1)]]);
    expect(results.map((r) => r.rowNumber)).toEqual([2, 4]);
  });
});

const MATERIAL_HEADER = [
  'Heat No',
  'Project',
  'Grade',
  'Item',
  'Size',
  'Sch',
  'Qty',
  'UOM',
  'Supplier',
  'PO No',
  'MTC No',
];

function materials(rows: ImportCell[][], existingHeats = [{ heatNo: 'H1111', projectId: 'p1' }]) {
  return validateMaterialImport(
    {
      rows,
      firstRowNumber: 2,
      mapping: autoMap(MATERIAL_HEADER, MATERIAL_IMPORT_FIELDS),
      choice: '',
    },
    { projects, existingHeats },
  );
}

describe('validateMaterialImport', () => {
  const pipe: ImportCell[] = [
    'h58k2210',
    'P-2401',
    'A106 Gr.B',
    'Pipe',
    6,
    'SCH 40',
    24,
    '',
    'Gulf Pipe Supplies LLC',
    'PO-24017',
    'MTC-104233',
  ];

  it('turns a complete row into a receive payload, with the unit taken from the item', () => {
    const [result] = materials([pipe]);
    expect(result?.status).toBe(ImportRowStatus.Ready);
    expect(result?.value).toMatchObject({
      heatNo: 'H58K2210',
      projectId: 'p1',
      grade: MaterialGrade.A106GrB,
      form: MaterialForm.Pipe,
      unit: MaterialUnit.Metre,
      location: IMPORT_DEFAULTS.location,
    });
    const elbow = materials([
      ['H2222', 'P-2401', 'A106 Gr.B', 'LR 90', 6, '40', 8, '', 'S', 'PO-1', ''],
    ]);
    expect(elbow[0]?.value?.unit).toBe(MaterialUnit.Piece);
  });

  it('needs whole numbers for pieces', () => {
    const [result] = materials([
      ['H3333', 'P-2401', 'A106 Gr.B', 'Tee', 6, '40', 2.5, 'pcs', 'S', 'PO-1', ''],
    ]);
    expect(result?.problems).toContain('whole number');
  });

  it('allows the same heat number on another project, not twice on one', () => {
    const results = materials([
      ['H1111', 'P-2402', ...pipe.slice(2)],
      ['H1111', 'P-2401', ...pipe.slice(2)],
    ]);
    expect(results[0]?.status).toBe(ImportRowStatus.Ready);
    expect(results[1]?.problems).toContain('already exists');
  });
});
