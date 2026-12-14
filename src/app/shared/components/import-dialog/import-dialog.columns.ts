import { ColDef } from 'ag-grid-community';
import { IMPORT_ROW_STATUS_CONFIG, MESSAGES } from '@core/constants';
import { ImportRowResult } from '@core/models';
import { keyColumn, numberColumn, statusColumn, textColumn } from '../data-grid/columns';

const C = MESSAGES.import.columns;

export function importPreviewColumns<T>(): ColDef<ImportRowResult<T>>[] {
  return [
    numberColumn<ImportRowResult<T>>('rowNumber', C.row, { width: 80, pinned: 'left' }),
    keyColumn<ImportRowResult<T>>('key', C.key, { width: 150 }),
    statusColumn<ImportRowResult<T>>('status', C.status, IMPORT_ROW_STATUS_CONFIG, { width: 160 }),
    // Problems wrap onto several lines, so every message in a row can be read.
    textColumn<ImportRowResult<T>>('problems', C.problems, {
      width: 360,
      wrapText: true,
      autoHeight: true,
      cellClass: 'cell-wrap',
    }),
    textColumn<ImportRowResult<T>>('summary', C.details, { width: 300 }),
  ];
}
