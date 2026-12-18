import { ColDef } from 'ag-grid-community';
import { PAINT_ITEM_TYPE_LABELS } from '@core/constants';
import { PaintDelivery, PaintTypeTotals } from '@core/models';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  numberColumn,
  textColumn,
} from '@shared/components/data-grid/columns';

export function buildTypeColumns(): ColDef<PaintTypeTotals>[] {
  return [
    labelColumn<PaintTypeTotals>('type', 'Type', PAINT_ITEM_TYPE_LABELS, {
      width: 140,
      cellClass: 'cell-strong',
      sortable: false,
    }),
    numberColumn<PaintTypeTotals>('pieces', 'Received', { suffix: ' pcs', sortable: false }),
    numberColumn<PaintTypeTotals>('inShop', 'In shop', { suffix: ' pcs', sortable: false }),
    numberColumn<PaintTypeTotals>('dispatched', 'Dispatched', {
      suffix: ' pcs',
      width: 120,
      sortable: false,
    }),
    numberColumn<PaintTypeTotals>('weightKg', 'Weight', {
      suffix: ' kg',
      width: 120,
      sortable: false,
    }),
    numberColumn<PaintTypeTotals>('areaM2', 'Area', {
      suffix: ' m²',
      decimals: 1,
      sortable: false,
    }),
  ];
}

export function buildDeliveryColumns(): ColDef<PaintDelivery>[] {
  return [
    keyColumn<PaintDelivery>('deliveryNoteNo', 'Delivery note', { sortable: false }),
    textColumn<PaintDelivery>('receivedFrom', 'From', { width: 180, sortable: false }),
    textColumn<PaintDelivery>('projectCode', 'Project', { width: 90, sortable: false }),
    dateColumn<PaintDelivery>('receivedOn', 'Received', 'date', { sortable: false }),
    numberColumn<PaintDelivery>('items', 'Lines', { width: 80, sortable: false }),
    numberColumn<PaintDelivery>('weightKg', 'Weight', {
      suffix: ' kg',
      width: 120,
      sortable: false,
    }),
  ];
}
