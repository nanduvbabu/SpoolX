import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import { PaintSystem, SavePaintSystemDto } from '../../models/paint.model';
import { PaintSystemRepository } from '../paint-system.repository';
import { withLatency } from './mock-latency';
import { audit, fail, MockDb, now } from './mock-db';

@Injectable()
export class MockPaintSystemRepository extends PaintSystemRepository {
  private readonly db = inject(MockDb);

  listAll(): Observable<readonly PaintSystem[]> {
    return withLatency(() =>
      [...this.db.paintSystems].sort((a, b) =>
        a.code.localeCompare(b.code, undefined, { numeric: true }),
      ),
    );
  }

  create(dto: SavePaintSystemDto): Observable<PaintSystem> {
    return withLatency(() => {
      this.assertUniqueCode(dto.code);
      const created: PaintSystem = { ...dto, ...audit() };
      this.db.paintSystems = [...this.db.paintSystems, created];
      return created;
    });
  }

  update(id: string, dto: SavePaintSystemDto): Observable<PaintSystem> {
    return withLatency(() => {
      const current =
        this.db.paintSystems.find((s) => s.id === id) ??
        fail('NOT_FOUND', MESSAGES.paint.systemNotFound);
      this.assertUniqueCode(dto.code, id);
      // Set the intermediate coat explicitly, so removing it from the system really removes it.
      const updated: PaintSystem = {
        ...current,
        ...dto,
        intermediate: dto.intermediate,
        updatedAt: now(),
      };
      this.db.paintSystems = this.db.paintSystems.map((s) => (s.id === id ? updated : s));
      return updated;
    });
  }

  private assertUniqueCode(code: string, exceptId?: string): void {
    const wanted = code.trim().toUpperCase();
    if (this.db.paintSystems.some((s) => s.id !== exceptId && s.code.toUpperCase() === wanted)) {
      fail('CONFLICT', MESSAGES.paint.duplicateSystem);
    }
  }
}
