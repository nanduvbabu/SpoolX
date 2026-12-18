import { ColDef } from 'ag-grid-community';
import { isDepartmentEnabled, PROJECT_STATUS_CONFIG } from '@core/constants';
import { Department } from '@core/enums';
import {
  dateColumn,
  keyColumn,
  numberColumn,
  progressColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { ProjectRow } from '../projects.store';

export function buildProjectColumns(): ColDef<ProjectRow>[] {
  // Spool counts and progress come from fabrication, so they show only when it is on.
  const fabrication = isDepartmentEnabled(Department.Fabrication);
  const columns: ColDef<ProjectRow>[] = [
    keyColumn<ProjectRow>('code', 'Code', { width: 110 }),
    textColumn<ProjectRow>('name', 'Project', { width: 330 }),
    textColumn<ProjectRow>('client', 'Client', { width: 150 }),
    textColumn<ProjectRow>('site', 'Site', { width: 240 }),
    statusColumn<ProjectRow>('status', 'Status', PROJECT_STATUS_CONFIG, { width: 140 }),
    numberColumn<ProjectRow>('totalSpools', 'Spools', { width: 100, sortable: false }),
    numberColumn<ProjectRow>('totalWeightKg', 'Weight', {
      suffix: ' kg',
      width: 120,
      sortable: false,
    }),
    progressColumn<ProjectRow>('progressPercent', 'Progress'),
    dateColumn<ProjectRow>('dueDate', 'Due'),
    textColumn<ProjectRow>('poNumber', 'PO no.', { width: 140, hide: true }),
  ];
  const spoolFields: readonly (keyof ProjectRow)[] = [
    'totalSpools',
    'totalWeightKg',
    'progressPercent',
  ];
  return fabrication
    ? columns
    : columns.filter((c) => !spoolFields.some((field) => field === c.field));
}
