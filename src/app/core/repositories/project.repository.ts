import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import {
  CreateProjectDto,
  Project,
  ProjectQuery,
  ProjectSummary,
  UpdateProjectDto,
} from '../models/project.model';

export abstract class ProjectRepository {
  abstract listAll(): Observable<readonly Project[]>;
  abstract list(query: ProjectQuery): Observable<Page<Project>>;
  abstract getById(id: string): Observable<Project>;
  abstract create(dto: CreateProjectDto): Observable<Project>;
  abstract update(id: string, dto: UpdateProjectDto): Observable<Project>;
  abstract summaries(): Observable<readonly ProjectSummary[]>;
}
