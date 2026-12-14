import { MESSAGES } from '../../constants/messages.constants';
import { ImportCell, ImportField, ImportMapping, ImportRow } from '../../models/import.model';

const E = MESSAGES.import.errors;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Days between Excel's day zero (1899-12-30) and the Unix epoch. */
const EXCEL_EPOCH_OFFSET_DAYS = 25569;
const MS_PER_DAY = 86_400_000;

/** Lower case letters and digits only, so "Spool No." and "spool_no" compare equal. */
export function normalizeTitle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Upper case letters and digits, without an ASTM, ASME or SA- prefix. For grade codes. */
export function normalizeCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^(ASTM|ASME)/, '')
    .replace(/^S(?=A\d)/, '')
    .replace(/GR(?=[A-Z0-9])/, '');
}

function utcDay(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month, day));
  const valid =
    date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day;
  return valid ? date.toISOString() : null;
}

function fullYear(year: number): number {
  return year < 100 ? 2000 + year : year;
}

export function cellText(cell: ImportCell | undefined): string {
  if (cell === null || cell === undefined) {
    return '';
  }
  if (cell instanceof Date) {
    return cell.toISOString().slice(0, 10);
  }
  return String(cell).trim();
}

export function isBlankRow(row: ImportRow): boolean {
  return row.every((cell) => cellText(cell) === '');
}

/** Reads numbers as shops write them: 1,200 · 2.5 · 1-1/2" · 3/4 · 245 kg · 10%. */
export function parseNumber(cell: ImportCell): number | null {
  if (typeof cell === 'number') {
    return Number.isFinite(cell) ? cell : null;
  }
  let text = cellText(cell)
    .replace(/(inches|inch|in|kgs|kg|%|")$/i, '')
    .trim();
  text = /^\d+,\d{1,2}$/.test(text) ? text.replace(',', '.') : text.replace(/,/g, '');
  if (text === '') {
    return null;
  }
  const fraction = /^(?:(\d+)[\s-]+)?(\d+)\/(\d+)$/.exec(text);
  if (fraction) {
    const denominator = Number(fraction[3]);
    return denominator ? Number(fraction[1] ?? 0) + Number(fraction[2]) / denominator : null;
  }
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

/**
 * Reads a date as an ISO string at UTC midnight. Accepts Excel dates and serial numbers,
 * 2027-03-31, and day-first dates as used in the Gulf: 31/03/2027, 31-03-27, 31-Mar-2027.
 */
export function parseDate(cell: ImportCell): string | null {
  if (cell instanceof Date) {
    return Number.isNaN(cell.getTime())
      ? null
      : utcDay(cell.getUTCFullYear(), cell.getUTCMonth(), cell.getUTCDate());
  }
  if (typeof cell === 'number') {
    if (cell < 1 || cell > 2_958_465) {
      return null;
    }
    const date = new Date(Math.round((cell - EXCEL_EPOCH_OFFSET_DAYS) * MS_PER_DAY));
    return utcDay(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  }
  const text = cellText(cell);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/.exec(text);
  if (iso) {
    return utcDay(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }
  const dayFirst = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(text);
  if (dayFirst) {
    return utcDay(fullYear(Number(dayFirst[3])), Number(dayFirst[2]) - 1, Number(dayFirst[1]));
  }
  const named = /^(\d{1,2})[\s-]([A-Za-z]{3})[A-Za-z]*[\s-,]+(\d{2}|\d{4})$/.exec(text);
  if (named) {
    const month = MONTHS.indexOf((named[2] ?? '').toLowerCase());
    return month < 0 ? null : utcDay(fullYear(Number(named[3])), month, Number(named[1]));
  }
  return null;
}

/** Matches each field to the first unused column whose title is its label or an alias. */
export function autoMap<K extends string>(
  header: ImportRow,
  fields: readonly ImportField<K>[],
): ImportMapping<K> {
  const titles = header.map((cell) => normalizeTitle(cellText(cell)));
  const used = new Set<number>();
  const mapping = {} as Record<K, number | null>;
  for (const field of fields) {
    const names = new Set([field.label, ...field.aliases].map(normalizeTitle));
    const index = titles.findIndex((title, i) => title !== '' && !used.has(i) && names.has(title));
    mapping[field.key] = index >= 0 ? index : null;
    if (index >= 0) {
      used.add(index);
    }
  }
  return mapping;
}

/** The row, among the first few, that matches the most field titles. */
export function findHeaderRow<K extends string>(
  rows: readonly ImportRow[],
  fields: readonly ImportField<K>[],
  scanRows: number,
): number {
  let best = 0;
  let bestScore = 0;
  rows.slice(0, scanRows).forEach((row, index) => {
    const score = Object.values<number | null>(autoMap(row, fields)).filter(
      (i) => i !== null,
    ).length;
    if (score > bestScore) {
      best = index;
      bestScore = score;
    }
  });
  return best;
}

/** Required fields that no column is matched to. */
export function missingRequired<K extends string>(
  fields: readonly ImportField<K>[],
  mapping: ImportMapping<K>,
): readonly ImportField<K>[] {
  return fields.filter((field) => field.required && mapping[field.key] === null);
}

/** Finds an enum value whose aliases match the text. */
export function matchAlias<E extends string>(
  text: string,
  aliases: Readonly<Record<E, readonly string[]>>,
  normalize: (value: string) => string = normalizeTitle,
): E | undefined {
  const wanted = normalize(text);
  const entries = Object.entries(aliases) as [E, readonly string[]][];
  return entries.find(([, names]) => names.some((name) => normalize(name) === wanted))?.[0];
}

/** Finds a list option equal to the text, or ending with it ("Bay A" for "Mussafah Bay A"). */
export function matchOption<T extends string>(text: string, options: readonly T[]): T | undefined {
  const wanted = normalizeTitle(text);
  if (wanted === '') {
    return undefined;
  }
  return (
    options.find((option) => normalizeTitle(option) === wanted) ??
    (wanted.length >= 4
      ? options.find((option) => normalizeTitle(option).endsWith(wanted))
      : undefined)
  );
}

/** Pipe schedule written as 40, SCH40, Sch. 40 or 80S, matched to the standard list. */
export function matchSchedule<T extends string>(
  text: string,
  schedules: readonly T[],
): T | undefined {
  const key = (value: string) => normalizeTitle(value).replace(/^(sch|schedule)/, '');
  const wanted = key(text);
  return wanted === '' ? undefined : schedules.find((s) => key(s) === wanted);
}

/** Reads one data row by field, collecting a message for every problem found. */
export class RowReader<K extends string> {
  readonly errors: string[] = [];

  constructor(
    private readonly row: ImportRow,
    private readonly mapping: ImportMapping<K>,
    private readonly labels: Readonly<Record<K, string>>,
  ) {}

  cell(key: K): ImportCell {
    const index = this.mapping[key];
    return index === null ? null : (this.row[index] ?? null);
  }

  /** Text of the cell, or undefined (with an error when required) when empty. */
  text(key: K, options: { required?: boolean; maxLength?: number } = {}): string | undefined {
    const value = cellText(this.cell(key));
    if (value === '') {
      if (options.required) {
        this.errors.push(E.required(this.labels[key]));
      }
      return undefined;
    }
    if (options.maxLength && value.length > options.maxLength) {
      this.errors.push(E.tooLong(this.labels[key], options.maxLength));
      return undefined;
    }
    return value;
  }

  number(
    key: K,
    options: { required?: boolean; min?: number; max?: number; integer?: boolean } = {},
  ): number | undefined {
    const raw = this.cell(key);
    const text = cellText(raw);
    if (text === '') {
      if (options.required) {
        this.errors.push(E.required(this.labels[key]));
      }
      return undefined;
    }
    const value = parseNumber(raw);
    if (value === null) {
      this.errors.push(E.notNumber(this.labels[key], text));
      return undefined;
    }
    if (options.integer && !Number.isInteger(value)) {
      this.errors.push(E.notWholeNumber(this.labels[key], text));
      return undefined;
    }
    const min = options.min ?? -Infinity;
    const max = options.max ?? Infinity;
    if (value < min || value > max) {
      this.errors.push(E.outOfRange(this.labels[key], min, max));
      return undefined;
    }
    return value;
  }

  date(key: K, options: { required?: boolean } = {}): string | undefined {
    const raw = this.cell(key);
    const text = cellText(raw);
    if (text === '') {
      if (options.required) {
        this.errors.push(E.required(this.labels[key]));
      }
      return undefined;
    }
    const value = parseDate(raw);
    if (value === null) {
      this.errors.push(E.notDate(this.labels[key], text));
      return undefined;
    }
    return value;
  }

  /** Text resolved through `resolve`, with an "not recognised" error when it finds nothing. */
  resolve<T>(
    key: K,
    resolve: (text: string) => T | undefined,
    options: { required?: boolean } = {},
  ): T | undefined {
    const text = this.text(key, options);
    if (text === undefined) {
      return undefined;
    }
    const value = resolve(text);
    if (value === undefined) {
      this.errors.push(E.unknownValue(this.labels[key], text));
    }
    return value;
  }

  fail(message: string): void {
    this.errors.push(message);
  }
}

/** Excel column letter for a 0-based index: 0 → A, 25 → Z, 26 → AA. */
export function columnLetter(index: number): string {
  let letter = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letter = String.fromCharCode(65 + ((n - 1) % 26)) + letter;
  }
  return letter;
}
