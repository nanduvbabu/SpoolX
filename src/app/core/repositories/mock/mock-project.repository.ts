import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { Page } from '../../models/common.model';
import {
  CreateProjectDto,
  Project,
  ProjectQuery,
  ProjectSummary,
  UpdateProjectDto,
} from '../../models/project.model';
import { applyListQuery } from '../../utils/list-query.utils';
import { spoolWeldProgress } from '../../utils/rules/spool.rules';
import { ProjectRepository } from '../project.repository';
import { withLatency } from './mock-latency';
import { audit, fail, MockDb, now } from './mock-db';

@Injectable()
export class MockProjectRepository extends ProjectRepository {
  private readonly db = inject(MockDb);

  listAll(): Observable<readonly Project[]> {
    return withLatency(() => [...this.db.projects]);
  }

  list(query: ProjectQuery): Observable<Page<Project>> {
    return withLatency(() =>
      applyListQuery(this.db.projects, query, ['code', 'name', 'client', 'site', 'poNumber']),
    );
  }

  getById(id: string): Observable<Project> {
    return withLatency(() => this.find(id));
  }

  create(dto: CreateProjectDto): Observable<Project> {
    return withLatency(() => {
      this.assertUniqueCode(dto.code);
      const project: Project = { ...dto, ...audit() };
      this.db.projects = [project, ...this.db.projects];
      return project;
    });
  }

  update(id: string, dto: UpdateProjectDto): Observable<Project> {
    return withLatency(() => {
      const current = this.find(id);
      if (dto.code && dto.code !== current.code) {
        this.assertUniqueCode(dto.code);
      }
      const updated: Project = { ...current, ...dto, updatedAt: now() };
      this.db.projects = this.db.projects.map((p) => (p.id === id ? updated : p));
      return updated;
    });
  }

  summaries(): Observable<readonly ProjectSummary[]> {
    return withLatency(() =>
      this.db.projects.map((project) => {
        const spools = this.db.spools.filter((s) => s.projectId === project.id);
        const dispatched = spools.filter((s) => s.status === SpoolStatus.Dispatched).length;
        const totalJoints = spools.reduce((sum, s) => sum + s.jointCount, 0);
        const welded = spools.reduce((sum, s) => sum + s.jointsWelded, 0);
        // Progress blends welding (60%) and dispatch (40%), a simple shop-floor measure.
        const progress = spools.length
          ? Math.round(
              spoolWeldProgress({ jointCount: totalJoints, jointsWelded: welded }) * 0.6 +
                (dispatched / spools.length) * 40,
            )
          : 0;
        return {
          projectId: project.id,
          totalSpools: spools.length,
          dispatchedSpools: dispatched,
          onHoldSpools: spools.filter((s) => s.status === SpoolStatus.OnHold).length,
          totalWeightKg: spools.reduce((sum, s) => sum + s.weightKg, 0),
          progressPercent: progress,
        };
      }),
    );
  }

  private find(id: string): Project {
    return (
      this.db.projects.find((p) => p.id === id) ?? fail('NOT_FOUND', MESSAGES.projects.notFound)
    );
  }

  private assertUniqueCode(code: string): void {
    if (this.db.projects.some((p) => p.code.toLowerCase() === code.toLowerCase())) {
      fail('CONFLICT', MESSAGES.projects.duplicateCode);
    }
  }
}
