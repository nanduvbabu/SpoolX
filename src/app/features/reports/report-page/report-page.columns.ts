import { ColDef } from 'ag-grid-community';
import { NDT_METHOD_LABELS } from '@core/constants';
import { NdtSummaryRow, ProjectStatusRow, WelderPerformanceRow } from '@core/models';
import {
  keyColumn,
  labelColumn,
  numberColumn,
  progressColumn,
  textColumn,
} from '@shared/components/data-grid/columns';

export const PROJECT_STATUS_COLUMNS: ColDef<ProjectStatusRow>[] = [
  keyColumn<ProjectStatusRow>('code', 'Code', { width: 100 }),
  textColumn<ProjectStatusRow>('name', 'Project', { width: 320 }),
  textColumn<ProjectStatusRow>('client', 'Client', { width: 140 }),
  numberColumn<ProjectStatusRow>('total', 'Spools', { width: 90 }),
  numberColumn<ProjectStatusRow>('notStarted', 'Not started', { width: 110 }),
  numberColumn<ProjectStatusRow>('inFabrication', 'Fabrication', { width: 115 }),
  numberColumn<ProjectStatusRow>('inQuality', 'Quality', { width: 95 }),
  numberColumn<ProjectStatusRow>('packed', 'Packed', { width: 95 }),
  numberColumn<ProjectStatusRow>('dispatched', 'Dispatched', { width: 110 }),
  numberColumn<ProjectStatusRow>('onHold', 'On hold', {
    width: 95,
    cellClassRules: { 'cell-warn': (p) => Number(p.value) > 0 },
  }),
  numberColumn<ProjectStatusRow>('weightKg', 'Weight', { suffix: ' kg', width: 120 }),
  progressColumn<ProjectStatusRow>('progressPercent', 'Progress', { sortable: true }),
];

export const WELDER_PERFORMANCE_COLUMNS: ColDef<WelderPerformanceRow>[] = [
  keyColumn<WelderPerformanceRow>('welderCode', 'Welder', { width: 110 }),
  textColumn<WelderPerformanceRow>('fullName', 'Name', { width: 220 }),
  numberColumn<WelderPerformanceRow>('welds', 'Welds'),
  numberColumn<WelderPerformanceRow>('tested', 'NDT tested'),
  numberColumn<WelderPerformanceRow>('rejected', 'Rejected', {
    cellClassRules: { 'cell-warn': (p) => Number(p.value) > 0 },
  }),
  numberColumn<WelderPerformanceRow>('repairRatePercent', 'Repair rate', {
    suffix: '%',
    decimals: 1,
    width: 130,
  }),
];

export const NDT_SUMMARY_COLUMNS: ColDef<NdtSummaryRow>[] = [
  labelColumn<NdtSummaryRow>('method', 'Method', NDT_METHOD_LABELS, {
    width: 240,
    cellClass: 'cell-strong',
  }),
  numberColumn<NdtSummaryRow>('total', 'Total'),
  numberColumn<NdtSummaryRow>('accepted', 'Accepted'),
  numberColumn<NdtSummaryRow>('rejected', 'Rejected', {
    cellClassRules: { 'cell-warn': (p) => Number(p.value) > 0 },
  }),
  numberColumn<NdtSummaryRow>('pending', 'Pending'),
  numberColumn<NdtSummaryRow>('rejectRatePercent', 'Reject rate', {
    suffix: '%',
    decimals: 1,
    width: 130,
  }),
];
