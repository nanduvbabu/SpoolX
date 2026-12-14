import { describe, expect, it } from 'vitest';
import { MATERIAL_GRADE_ALIASES, SPOOL_IMPORT_FIELDS } from '../../constants/import.constants';
import { FABRICATION_BAYS, PIPE_SCHEDULES } from '../../constants/material.constants';
import { MaterialGrade } from '../../enums/material-grade.enum';
import {
  autoMap,
  columnLetter,
  findHeaderRow,
  matchAlias,
  matchOption,
  matchSchedule,
  missingRequired,
  normalizeCode,
  parseDate,
  parseNumber,
} from './import-cells';

describe('parseNumber', () => {
  it.each([
    [6, 6],
    ['245', 245],
    ['1,200', 1200],
    ['2,5', 2.5],
    ['2.5', 2.5],
    ['6"', 6],
    ['6 inch', 6],
    ['245 kg', 245],
    ['10%', 10],
    ['1-1/2', 1.5],
    ['1 1/2"', 1.5],
    ['3/4', 0.75],
    ['11/2', 5.5],
  ])('reads %s as %s', (cell, expected) => {
    expect(parseNumber(cell)).toBe(expected);
  });

  it.each(['', 'six', '1/0', null])('rejects %s', (cell) => {
    expect(parseNumber(cell)).toBeNull();
  });
});

describe('parseDate', () => {
  const day = '2027-03-31T00:00:00.000Z';

  it.each([
    [new Date(Date.UTC(2027, 2, 31)), day],
    [46477, day],
    ['2027-03-31', day],
    ['31/03/2027', day],
    ['31-03-27', day],
    ['31.03.2027', day],
    ['31-Mar-2027', day],
    ['31 March 2027', day],
  ])('reads %s', (cell, expected) => {
    expect(parseDate(cell)).toBe(expected);
  });

  it.each(['31/02/2027', '2027-13-01', 'soon', '03/31/2027'])('rejects %s', (cell) => {
    expect(parseDate(cell)).toBeNull();
  });
});

describe('column matching', () => {
  const header = [
    'Sr.',
    'SPOOL NO',
    'Line Number',
    'ISO Dwg No.',
    'Rev',
    'Size',
    'Sch',
    'Grade',
    'Wt (kg)',
    'No. of Joints',
  ];

  it('matches common column titles to fields', () => {
    const mapping = autoMap(header, SPOOL_IMPORT_FIELDS);
    expect(mapping.spoolNo).toBe(1);
    expect(mapping.lineNo).toBe(2);
    expect(mapping.isoDrawingNo).toBe(3);
    expect(mapping.revision).toBe(4);
    expect(mapping.sizeInch).toBe(5);
    expect(mapping.schedule).toBe(6);
    expect(mapping.material).toBe(7);
    expect(mapping.weightKg).toBe(8);
    expect(mapping.jointCount).toBe(9);
    expect(mapping.project).toBeNull();
    expect(missingRequired(SPOOL_IMPORT_FIELDS, mapping)).toEqual([]);
  });

  it('finds the title row below a title block', () => {
    const rows = [
      ['ADNOC Gas - Spool list'],
      ['Rev 2', '', 'Date 14/12/2026'],
      [],
      header,
      ['1', 'SP-1'],
    ];
    expect(findHeaderRow(rows, SPOOL_IMPORT_FIELDS, 15)).toBe(3);
  });

  it('lists required fields without a column', () => {
    const mapping = autoMap(['Spool no.'], SPOOL_IMPORT_FIELDS);
    expect(missingRequired(SPOOL_IMPORT_FIELDS, mapping).map((f) => f.key)).toContain('lineNo');
  });
});

describe('value matching', () => {
  it.each([
    ['A106 Gr.B', MaterialGrade.A106GrB],
    ['SA-106 B', MaterialGrade.A106GrB],
    ['ASTM A106 Gr. B', MaterialGrade.A106GrB],
    ['A333 GR.6', MaterialGrade.A333Gr6],
    ['SS316L', MaterialGrade.A312Tp316L],
    ['UNS S31803', MaterialGrade.A790Duplex],
  ])('matches grade %s', (text, grade) => {
    expect(matchAlias(text, MATERIAL_GRADE_ALIASES, normalizeCode)).toBe(grade);
  });

  it('does not guess an unknown grade', () => {
    expect(matchAlias('A105', MATERIAL_GRADE_ALIASES, normalizeCode)).toBeUndefined();
  });

  it.each([
    ['40', 'SCH 40'],
    ['SCH40', 'SCH 40'],
    ['Sch. 80S', 'SCH 80S'],
    ['xs', 'XS'],
  ])('matches schedule %s', (text, schedule) => {
    expect(matchSchedule(text, PIPE_SCHEDULES)).toBe(schedule);
  });

  it('matches a bay by its short name, but not by a single letter', () => {
    expect(matchOption('Bay C', FABRICATION_BAYS)).toBe('Mussafah Bay C');
    expect(matchOption('C', FABRICATION_BAYS)).toBeUndefined();
  });
});

describe('columnLetter', () => {
  it.each([
    [0, 'A'],
    [25, 'Z'],
    [26, 'AA'],
    [701, 'ZZ'],
  ])('names column %s as %s', (index, letter) => {
    expect(columnLetter(index)).toBe(letter);
  });
});
