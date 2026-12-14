import { WeldJointStatus, WeldType } from '../enums/weld-joint-status.enum';
import { AuditFields } from './common.model';

export interface WeldJoint extends AuditFields {
  readonly spoolId: string;
  readonly jointNo: string;
  readonly weldType: WeldType;
  readonly sizeInch: number;
  readonly welderCode?: string;
  readonly wpsNo?: string;
  readonly weldedAt?: string;
  readonly status: WeldJointStatus;
  readonly repairCount: number;
}
