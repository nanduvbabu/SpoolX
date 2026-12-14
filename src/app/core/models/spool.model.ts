import { MaterialGrade } from '../enums/material-grade.enum';
import { SpoolStatus } from '../enums/spool-status.enum';
import { AuditFields, ListQuery } from './common.model';

export interface Spool extends AuditFields {
  readonly spoolNo: string;
  readonly projectId: string;
  readonly lineNo: string;
  readonly isoDrawingNo: string;
  readonly revision: string;
  readonly sizeInch: number;
  readonly schedule: string;
  readonly material: MaterialGrade;
  readonly status: SpoolStatus;
  readonly weightKg: number;
  readonly jointCount: number;
  readonly jointsWelded: number;
  /** Required NDT coverage in percent. */
  readonly ndtPercent: number;
  readonly bay: string;
  readonly requiredDate: string;
  readonly holdReason?: string;
  readonly remarks?: string;
}

export interface CreateSpoolDto {
  readonly spoolNo: string;
  readonly projectId: string;
  readonly lineNo: string;
  readonly isoDrawingNo: string;
  readonly revision: string;
  readonly sizeInch: number;
  readonly schedule: string;
  readonly material: MaterialGrade;
  readonly weightKg: number;
  readonly jointCount: number;
  readonly ndtPercent: number;
  readonly bay: string;
  readonly requiredDate: string;
  readonly remarks?: string;
}

export type UpdateSpoolDto = Partial<CreateSpoolDto>;

export interface SpoolFilter {
  readonly status: SpoolStatus;
  readonly projectId: string;
  readonly material: MaterialGrade;
}

export type SpoolQuery = ListQuery<SpoolFilter>;

export interface SpoolHistoryEntry {
  readonly id: string;
  readonly spoolId: string;
  readonly status: SpoolStatus;
  readonly at: string;
  readonly by: string;
  readonly note?: string;
}
