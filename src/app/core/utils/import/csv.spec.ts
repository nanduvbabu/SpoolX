import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from './csv';

describe('CSV', () => {
  it('round-trips quotes, commas and line breaks', () => {
    const rows = [
      ['Line no.', 'Remarks'],
      ['6"-P-1042-A1A', 'Hold, awaiting "IFC" rev\nsee RFI'],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it('reads semicolon files and ignores a byte order mark', () => {
    expect(parseCsv('\uFEFFSpool no.;Size\r\nSP-1;2,5\r\n')).toEqual([
      ['Spool no.', 'Size'],
      ['SP-1', '2,5'],
    ]);
  });
});
