import { ColDef } from 'ag-grid-community';
import { WELD_JOINT_STATUS_CONFIG, WELD_TYPE_LABELS } from '@core/constants';
import { WeldJoint } from '@core/models';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  numberColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';

export function buildJointColumns(): ColDef<WeldJoint>[] {
  return [
    keyColumn<WeldJoint>('jointNo', 'Joint', { width: 90 }),
    labelColumn<WeldJoint>('weldType', 'Type', WELD_TYPE_LABELS, { width: 130 }),
    numberColumn<WeldJoint>('sizeInch', 'Size', { suffix: '"', width: 90 }),
    statusColumn<WeldJoint>('status', 'Status', WELD_JOINT_STATUS_CONFIG, { width: 160 }),
    textColumn<WeldJoint>('welderCode', 'Welder', { width: 110 }),
    textColumn<WeldJoint>('wpsNo', 'WPS', { width: 140 }),
    dateColumn<WeldJoint>('weldedAt', 'Welded on'),
    numberColumn<WeldJoint>('repairCount', 'Repairs', {
      width: 100,
      cellClassRules: { 'cell-warn': (p) => Number(p.value) > 0 },
    }),
  ];
}
