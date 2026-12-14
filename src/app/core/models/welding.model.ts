import { MaterialGrade } from '../enums/material-grade.enum';
import { WeldJointStatus } from '../enums/weld-joint-status.enum';
import { WeldJoint } from './weld-joint.model';
import { WeldProcess } from '../enums/welding.enums';
import { AuditFields, ListQuery } from './common.model';

export interface Welder extends AuditFields {
  readonly code: string;
  readonly fullName: string;
  readonly nationality: string;
  readonly processes: readonly WeldProcess[];
  readonly qualifiedGrades: readonly MaterialGrade[];
  readonly certificateNo: string;
  readonly qualifiedOn: string;
  readonly expiresOn: string;
  readonly active: boolean;
}

export interface CreateWelderDto {
  readonly code: string;
  readonly fullName: string;
  readonly nationality: string;
  readonly processes: readonly WeldProcess[];
  readonly qualifiedGrades: readonly MaterialGrade[];
  readonly certificateNo: string;
  readonly qualifiedOn: string;
  readonly expiresOn: string;
  readonly active: boolean;
}

export type UpdateWelderDto = Partial<CreateWelderDto>;

export interface Wps extends AuditFields {
  readonly wpsNo: string;
  readonly revision: string;
  readonly process: WeldProcess;
  readonly grades: readonly MaterialGrade[];
  readonly thicknessRange: string;
  readonly pqrNo: string;
  readonly approved: boolean;
}

/** Weld performance per welder, computed from joints. */
export interface WelderStats {
  readonly welderCode: string;
  readonly welds: number;
  readonly rejected: number;
  readonly repairRatePercent: number;
}

export interface WelderFilter {
  readonly active: boolean;
}

export type WelderQuery = ListQuery<WelderFilter>;

export interface WeldLogFilter {
  readonly status: WeldJointStatus;
  readonly welderCode: string;
  readonly spoolId: string;
}

export type WeldLogQuery = ListQuery<WeldLogFilter>;

export interface LogWeldDto {
  readonly welderCode: string;
  readonly wpsNo: string;
  readonly weldedAt: string;
}

/** Weld joint joined with its spool, for the weld log. */
export interface WeldLogEntry extends WeldJoint {
  readonly spoolNo: string;
  readonly projectId: string;
  readonly material: MaterialGrade;
}
