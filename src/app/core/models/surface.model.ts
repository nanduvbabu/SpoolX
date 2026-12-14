import { SurfaceStatus, SurfaceSystem } from '../enums/surface.enums';
import { AuditFields, ListQuery } from './common.model';

export interface SurfaceRecord extends AuditFields {
  readonly spoolId: string;
  readonly system: SurfaceSystem;
  readonly status: SurfaceStatus;
  readonly dftMicrons?: number;
  readonly specifiedDftMicrons: number;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly inspector?: string;
}

export interface UpdateSurfaceDto {
  readonly status: SurfaceStatus;
  readonly dftMicrons?: number;
  readonly inspector?: string;
}

export interface SurfaceFilter {
  readonly status: SurfaceStatus;
  readonly system: SurfaceSystem;
}

export type SurfaceQuery = ListQuery<SurfaceFilter>;

export interface SurfaceRow extends SurfaceRecord {
  readonly spoolNo: string;
  readonly projectId: string;
  readonly areaM2: number;
}
