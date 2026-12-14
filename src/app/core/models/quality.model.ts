import { NcrSeverity, NcrStatus, NdtMethod, NdtResult } from '../enums/quality.enums';
import { AuditFields, ListQuery } from './common.model';

export interface NdtRecord extends AuditFields {
  readonly reportNo: string;
  readonly spoolId: string;
  readonly jointId: string;
  readonly jointNo: string;
  readonly method: NdtMethod;
  readonly result: NdtResult;
  readonly inspector: string;
  readonly requestedAt: string;
  readonly inspectedAt?: string;
  readonly defect?: string;
}

export interface RecordNdtResultDto {
  readonly result: NdtResult.Accepted | NdtResult.Rejected;
  readonly inspector: string;
  readonly defect?: string;
}

export interface NdtFilter {
  readonly result: NdtResult;
  readonly method: NdtMethod;
  readonly spoolId: string;
}

export type NdtQuery = ListQuery<NdtFilter>;

export interface Ncr extends AuditFields {
  readonly ncrNo: string;
  readonly spoolId: string;
  readonly title: string;
  readonly description: string;
  readonly severity: NcrSeverity;
  readonly status: NcrStatus;
  readonly raisedBy: string;
  readonly raisedAt: string;
  readonly closedAt?: string;
  readonly correctiveAction?: string;
}

export interface CreateNcrDto {
  readonly spoolId: string;
  readonly title: string;
  readonly description: string;
  readonly severity: NcrSeverity;
}

export interface NcrFilter {
  readonly status: NcrStatus;
  readonly severity: NcrSeverity;
  readonly spoolId: string;
}

export type NcrQuery = ListQuery<NcrFilter>;

export interface NdtRow extends NdtRecord {
  readonly spoolNo: string;
}

export interface NcrRow extends Ncr {
  readonly spoolNo: string;
}

export interface NdtResultOutcome {
  readonly record: NdtRecord;
  /** True when a joint that was already repaired failed again (rule 4). */
  readonly repeatFailure: boolean;
}
