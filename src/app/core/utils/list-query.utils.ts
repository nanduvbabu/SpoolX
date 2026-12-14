import { ListQuery, Page } from '../models/common.model';

/**
 * Applies search, filters, sorting and paging in memory.
 * Used by mock repositories so the UI works against real paging semantics.
 */
export function applyListQuery<T extends object, F>(
  items: readonly T[],
  query: ListQuery<F>,
  searchFields: readonly (keyof T)[],
): Page<T> {
  const term = query.search?.trim().toLowerCase() ?? '';
  const filters = Object.entries(query.filters ?? {}).filter(
    ([, value]) => value !== undefined && value !== null && value !== '',
  );

  let result = items.filter((item) => {
    const record = item as Record<string, unknown>;
    const matchesFilters = filters.every(([key, value]) => record[key] === value);
    const matchesSearch =
      !term ||
      searchFields.some((field) =>
        String(item[field] ?? '')
          .toLowerCase()
          .includes(term),
      );
    return matchesFilters && matchesSearch;
  });

  const sort = query.sort;
  if (sort) {
    const direction = sort.direction === 'asc' ? 1 : -1;
    result = [...result].sort((a, b) => {
      const left = (a as Record<string, unknown>)[sort.field];
      const right = (b as Record<string, unknown>)[sort.field];
      if (typeof left === 'number' && typeof right === 'number') {
        return (left - right) * direction;
      }
      return (
        String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true }) *
        direction
      );
    });
  }

  const start = query.page * query.pageSize;
  return { items: result.slice(start, start + query.pageSize), total: result.length };
}
