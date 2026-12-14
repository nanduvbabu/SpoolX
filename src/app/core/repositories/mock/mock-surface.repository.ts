import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { SurfaceStatus } from '../../enums/surface.enums';
import { Page } from '../../models/common.model';
import {
  SurfaceQuery,
  SurfaceRecord,
  SurfaceRow,
  UpdateSurfaceDto,
} from '../../models/surface.model';
import { canChangeSurfaceRecord, canUpdateSurface } from '../../utils/rules/dispatch.rules';
import { applyListQuery } from '../../utils/list-query.utils';
import { SurfaceRepository } from '../surface.repository';
import { withLatency } from './mock-latency';
import { assertRule, fail, MockDb, now } from './mock-db';

@Injectable()
export class MockSurfaceRepository extends SurfaceRepository {
  private readonly db = inject(MockDb);

  list(query: SurfaceQuery): Observable<Page<SurfaceRow>> {
    return withLatency(() =>
      applyListQuery(
        this.db.surface.map((r) => this.toRow(r)),
        query,
        ['spoolNo', 'inspector'],
      ),
    );
  }

  update(id: string, dto: UpdateSurfaceDto): Observable<SurfaceRow> {
    return withLatency(() => {
      const current =
        this.db.surface.find((r) => r.id === id) ?? fail('NOT_FOUND', MESSAGES.common.genericError);
      const spool = this.db.spool(current.spoolId);
      assertRule(canUpdateSurface(spool, dto.status));
      assertRule(canChangeSurfaceRecord(current, dto));
      const updated: SurfaceRecord = {
        ...current,
        ...dto,
        startedAt: current.startedAt ?? (dto.status !== SurfaceStatus.Queued ? now() : undefined),
        completedAt: dto.status === SurfaceStatus.Completed ? now() : undefined,
        updatedAt: now(),
      };
      this.db.surface = this.db.surface.map((r) => (r.id === id ? updated : r));
      if (dto.status === SurfaceStatus.Completed && spool.status === SpoolStatus.SurfaceTreatment) {
        this.db.moveSpool(spool.id, SpoolStatus.FinalQc, 'Surface treatment completed.');
      }
      return this.toRow(updated);
    });
  }

  private toRow(record: SurfaceRecord): SurfaceRow {
    const spool = this.db.spools.find((s) => s.id === record.spoolId);
    // Outside surface area of the pipe, roughly 3 m of pipe per spool.
    const areaM2 = spool ? Math.round(Math.PI * spool.sizeInch * 0.0254 * 3 * 10) / 10 : 0;
    return { ...record, spoolNo: spool?.spoolNo ?? '', projectId: spool?.projectId ?? '', areaM2 };
  }
}
