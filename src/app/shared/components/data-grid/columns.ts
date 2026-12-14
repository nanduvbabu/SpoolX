import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { MESSAGES } from '@core/constants';
import { StatusConfig } from '@core/models';
import { formatDate, formatRelative } from '@core/utils/date.utils';
import { ProgressRenderer } from './renderers/progress-renderer';
import { StatusChipRenderer, StatusChipRendererParams } from './renderers/status-chip-renderer';

/**
 * Column builders so every grid aligns the same way:
 * text left, numbers right with tabular digits, chips and progress bars centred vertically.
 */
type Field<T> = keyof T & string;
type Extra<T> = Partial<ColDef<T>>;

const dash = MESSAGES.common.noValue;

export function keyColumn<T>(field: Field<T>, headerName: string, extra: Extra<T> = {}): ColDef<T> {
  return {
    field,
    headerName,
    width: 140,
    minWidth: 120,
    pinned: 'left',
    cellClass: 'cell-strong',
    ...extra,
  } as ColDef<T>;
}

export function textColumn<T>(
  field: Field<T>,
  headerName: string,
  extra: Extra<T> = {},
): ColDef<T> {
  return {
    field,
    headerName,
    width: 160,
    valueFormatter: (p: ValueFormatterParams<T>) =>
      p.value === null || p.value === undefined || p.value === '' ? dash : String(p.value),
    // Long text is cut with an ellipsis; the full value shows on hover.
    tooltipValueGetter: (p) =>
      p.valueFormatted ?? (p.value === undefined ? undefined : String(p.value)),
    ...extra,
  } as ColDef<T>;
}

export function labelColumn<T>(
  field: Field<T>,
  headerName: string,
  labels: Readonly<Record<string, string>>,
  extra: Extra<T> = {},
): ColDef<T> {
  return textColumn<T>(field, headerName, {
    valueFormatter: (p) => (p.value ? (labels[String(p.value)] ?? String(p.value)) : dash),
    ...extra,
  });
}

export function numberColumn<T>(
  field: Field<T>,
  headerName: string,
  options: { readonly suffix?: string; readonly decimals?: number } & Extra<T> = {},
): ColDef<T> {
  const { suffix = '', decimals = 0, ...extra } = options;
  return {
    field,
    headerName,
    width: 110,
    type: 'rightAligned',
    // Setting cellClass replaces the class the rightAligned type adds, so keep it here.
    cellClass: ['ag-right-aligned-cell', 'cell-num'],
    valueFormatter: (p: ValueFormatterParams<T>) =>
      p.value === null || p.value === undefined
        ? dash
        : `${Number(p.value).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`,
    ...extra,
  } as ColDef<T>;
}

export function dateColumn<T>(
  field: Field<T>,
  headerName: string,
  style: 'date' | 'relative' = 'date',
  extra: Extra<T> = {},
): ColDef<T> {
  return {
    field,
    headerName,
    width: 130,
    cellClass: 'cell-num',
    valueFormatter: (p: ValueFormatterParams<T>) =>
      (style === 'relative'
        ? formatRelative(p.value as string | undefined)
        : formatDate(p.value as string | undefined)) || dash,
    ...extra,
  } as ColDef<T>;
}

export function statusColumn<T>(
  field: Field<T>,
  headerName: string,
  configMap: Readonly<Record<string, StatusConfig>>,
  extra: Extra<T> = {},
): ColDef<T> {
  return {
    field,
    headerName,
    width: 170,
    minWidth: 140,
    cellRenderer: StatusChipRenderer,
    cellRendererParams: { configMap } satisfies StatusChipRendererParams,
    ...extra,
  } as ColDef<T>;
}

export function progressColumn<T>(
  field: Field<T>,
  headerName: string,
  extra: Extra<T> = {},
): ColDef<T> {
  return {
    field,
    headerName,
    width: 160,
    minWidth: 140,
    sortable: false,
    cellRenderer: ProgressRenderer,
    ...extra,
  } as ColDef<T>;
}
