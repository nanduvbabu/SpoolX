import { ProjectStatus } from '../enums/project-status.enum';
import { AuditFields, ListQuery } from './common.model';

export interface Project extends AuditFields {
  readonly code: string;
  readonly name: string;
  readonly client: string;
  readonly site: string;
  readonly poNumber: string;
  readonly status: ProjectStatus;
  readonly manager: string;
  readonly startDate: string;
  readonly dueDate: string;
}

export interface CreateProjectDto {
  readonly code: string;
  readonly name: string;
  readonly client: string;
  readonly site: string;
  readonly poNumber: string;
  readonly status: ProjectStatus;
  readonly manager: string;
  readonly startDate: string;
  readonly dueDate: string;
}

export type UpdateProjectDto = Partial<CreateProjectDto>;

export interface ProjectFilter {
  readonly status: ProjectStatus;
  readonly client: string;
}

export type ProjectQuery = ListQuery<ProjectFilter>;

/** Spool counts for one project, computed by the repository. */
export interface ProjectSummary {
  readonly projectId: string;
  readonly totalSpools: number;
  readonly dispatchedSpools: number;
  readonly onHoldSpools: number;
  readonly totalWeightKg: number;
  readonly progressPercent: number;
}
