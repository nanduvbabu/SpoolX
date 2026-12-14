import { ImportRowStatus } from '../enums/import.enum';

/** One cell as read from an Excel or CSV file. */
export type ImportCell = string | number | boolean | Date | null;
export type ImportRow = readonly ImportCell[];

export interface ImportSheet {
  readonly name: string;
  readonly rows: readonly ImportRow[];
}

/** A field the import fills, and the column titles that usually hold it in shop files. */
export interface ImportField<K extends string = string> {
  readonly key: K;
  readonly label: string;
  readonly required: boolean;
  /** Column titles matched automatically. Case, spaces and punctuation are ignored. */
  readonly aliases: readonly string[];
  /** Sample value written into the template file. */
  readonly example: string;
  /** What the import uses when the column is missing or the cell is empty. */
  readonly defaultText?: string;
}

/** Sheet column index for each field, or null when the file has no such column. */
export type ImportMapping<K extends string = string> = Readonly<Record<K, number | null>>;

/** A file-wide choice, for example the project to use when the file has no project column. */
export interface ImportChoiceOption {
  readonly value: string;
  readonly label: string;
}

export interface ImportInput<K extends string = string> {
  /** Data rows only, without the title row. */
  readonly rows: readonly ImportRow[];
  /** Row number of the first data row, as Excel shows it. */
  readonly firstRowNumber: number;
  readonly mapping: ImportMapping<K>;
  /** Value of the file-wide choice, empty when none is chosen. */
  readonly choice: string;
}

export interface ImportRowResult<T> {
  /** Row number as Excel shows it (1-based). */
  readonly rowNumber: number;
  /** What identifies the row to a person: the spool or heat number. */
  readonly key: string;
  readonly summary: string;
  readonly status: ImportRowStatus;
  readonly problems: string;
  readonly value?: T;
}
