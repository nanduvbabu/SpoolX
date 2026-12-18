import { ColDef } from 'ag-grid-community';
import {
  MESSAGES,
  PAINT_ITEM_TYPE_LABELS,
  PAINT_STAGE_CONFIG,
  PAINT_STEP_CONFIG,
} from '@core/constants';
import { PaintItemRow } from '@core/models';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  numberColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';

const text = MESSAGES.paint;

/** What the item is waiting for, flagged when the last attempt was rejected. */
function nextStepText(row: PaintItemRow | undefined): string {
  if (!row) {
    return '';
  }
  if (row.reworkStep) {
    return text.reworkOf(PAINT_STEP_CONFIG[row.reworkStep].label);
  }
  return row.nextStep ? PAINT_STEP_CONFIG[row.nextStep].label : text.done;
}

export function buildPaintItemColumns(): ColDef<PaintItemRow>[] {
  return [
    keyColumn<PaintItemRow>('markNo', 'Mark no.', { width: 150 }),
    textColumn<PaintItemRow>('projectCode', 'Project', { width: 100, sortable: false }),
    labelColumn<PaintItemRow>('type', 'Type', PAINT_ITEM_TYPE_LABELS, { width: 120 }),
    textColumn<PaintItemRow>('description', 'Description', { width: 240 }),
    statusColumn<PaintItemRow>('stage', 'Stage', PAINT_STAGE_CONFIG, { width: 180 }),
    textColumn<PaintItemRow>('nextStep', text.nextStep, {
      width: 170,
      sortable: false,
      valueGetter: (p) => nextStepText(p.data),
      cellClassRules: { 'cell-warn': (p) => !!p.data?.reworkStep },
    }),
    textColumn<PaintItemRow>('systemCode', 'System', { width: 100, sortable: false }),
    numberColumn<PaintItemRow>('quantity', 'Qty', { suffix: ' pcs', width: 100 }),
    numberColumn<PaintItemRow>('weightKg', 'Weight', { suffix: ' kg', width: 120 }),
    numberColumn<PaintItemRow>('areaM2', 'Area', { suffix: ' m²', decimals: 1, width: 110 }),
    textColumn<PaintItemRow>('receivedFrom', 'Received from', { width: 210 }),
    textColumn<PaintItemRow>('deliveryNoteNo', 'Delivery note', { width: 140 }),
    dateColumn<PaintItemRow>('receivedOn', 'Received'),
    dateColumn<PaintItemRow>('updatedAt', 'Last update', 'relative', { width: 140 }),
  ];
}
