import { MaterialGrade } from '../enums/material-grade.enum';
import { HeatStatus, MaterialForm, MaterialUnit } from '../enums/material.enums';
import { AuditFields, ListQuery } from './common.model';

/** One received lot of material, identified by its heat number and MTC. */
export interface HeatNumber extends AuditFields {
  readonly heatNo: string;
  readonly projectId: string;
  readonly grade: MaterialGrade;
  readonly form: MaterialForm;
  readonly sizeInch: number;
  readonly schedule: string;
  readonly quantity: number;
  readonly issuedQuantity: number;
  readonly unit: MaterialUnit;
  readonly supplier: string;
  readonly poNumber: string;
  readonly mtcNo?: string;
  readonly status: HeatStatus;
  readonly location: string;
  readonly receivedAt: string;
  readonly remarks?: string;
}

export interface ReceiveMaterialDto {
  readonly heatNo: string;
  readonly projectId: string;
  readonly grade: MaterialGrade;
  readonly form: MaterialForm;
  readonly sizeInch: number;
  readonly schedule: string;
  readonly quantity: number;
  readonly unit: MaterialUnit;
  readonly supplier: string;
  readonly poNumber: string;
  readonly mtcNo?: string;
  readonly location: string;
  readonly remarks?: string;
}

/** Identifies a heat number: the same heat may be received for different projects. */
export interface HeatKey {
  readonly heatNo: string;
  readonly projectId: string;
}

export interface MaterialIssue {
  readonly id: string;
  readonly heatId: string;
  readonly spoolId: string;
  readonly quantity: number;
  readonly issuedAt: string;
  readonly issuedBy: string;
}

export interface IssueMaterialDto {
  readonly spoolId: string;
  readonly quantity: number;
}

export interface HeatFilter {
  readonly status: HeatStatus;
  readonly projectId: string;
  readonly grade: MaterialGrade;
}

export type HeatQuery = ListQuery<HeatFilter>;

export interface MaterialIssueRow extends MaterialIssue {
  readonly spoolNo: string;
}
