import { ColDef } from 'ag-grid-community';
import { MATERIAL_GRADE_LABELS, SPOOL_STATUS_CONFIG } from '@core/constants';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  numberColumn,
  progressColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { SpoolRow } from '../spools.store';

export function buildSpoolColumns(): ColDef<SpoolRow>[] {
  return [
    keyColumn<SpoolRow>('spoolNo', 'Spool no.', { width: 150 }),
    textColumn<SpoolRow>('projectCode', 'Project', { width: 100, sortable: false }),
    textColumn<SpoolRow>('lineNo', 'Line no.', { width: 190 }),
    textColumn<SpoolRow>('isoDrawingNo', 'ISO drawing', { width: 210, hide: true }),
    statusColumn<SpoolRow>('status', 'Status', SPOOL_STATUS_CONFIG, { width: 190 }),
    progressColumn<SpoolRow>('progress', 'Welding', { width: 170 }),
    numberColumn<SpoolRow>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    labelColumn<SpoolRow>('material', 'Material', MATERIAL_GRADE_LABELS, { width: 190 }),
    textColumn<SpoolRow>('bay', 'Bay', { width: 170 }),
    dateColumn<SpoolRow>('requiredDate', 'Required'),
    dateColumn<SpoolRow>('updatedAt', 'Last update', 'relative', { width: 140 }),
  ];
}
