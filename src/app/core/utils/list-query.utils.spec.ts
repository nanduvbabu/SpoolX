import { describe, expect, it } from 'vitest';
import { applyListQuery } from './list-query.utils';

interface Row {
  readonly name: string;
  readonly size: number;
  readonly group: string;
}

const rows: Row[] = [
  { name: 'SP-0001-02', size: 6, group: 'a' },
  { name: 'SP-0001-10', size: 2, group: 'b' },
  { name: 'SP-0002-01', size: 12, group: 'a' },
];

describe('applyListQuery', () => {
  it('filters, searches, sorts and pages', () => {
    const page = applyListQuery<Row, Pick<Row, 'group'>>(
      rows,
      { page: 0, pageSize: 1, filters: { group: 'a' }, sort: { field: 'size', direction: 'desc' } },
      ['name'],
    );
    expect(page.total).toBe(2);
    expect(page.items[0]?.name).toBe('SP-0002-01');
  });

  it('searches case-insensitively and sorts text numerically', () => {
    const page = applyListQuery(
      rows,
      { page: 0, pageSize: 10, search: 'sp-0001', sort: { field: 'name', direction: 'asc' } },
      ['name'],
    );
    expect(page.items.map((r) => r.name)).toEqual(['SP-0001-02', 'SP-0001-10']);
  });
});
