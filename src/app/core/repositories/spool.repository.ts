import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import {
  CreateSpoolDto,
  Spool,
  SpoolHistoryEntry,
  SpoolQuery,
  UpdateSpoolDto,
} from '../models/spool.model';

export abstract class SpoolRepository {
  abstract list(query: SpoolQuery): Observable<Page<Spool>>;
  abstract getById(id: string): Observable<Spool>;
  abstract create(dto: CreateSpoolDto): Observable<Spool>;
  abstract update(id: string, dto: UpdateSpoolDto): Observable<Spool>;
  abstract delete(id: string): Observable<void>;
  /** Moves the spool to its next production stage. Enforces the spool rules. */
  abstract advanceStatus(id: string, note?: string): Observable<Spool>;
  abstract getHistory(id: string): Observable<readonly SpoolHistoryEntry[]>;
  /** Every registered spool number, so an import can flag duplicates before saving. */
  abstract listSpoolNumbers(): Observable<readonly string[]>;
  /**
   * Creates many spools at once, with their planned weld joints. All or nothing: a duplicate
   * spool number rejects the whole batch. Returns how many were created.
   */
  abstract importMany(dtos: readonly CreateSpoolDto[]): Observable<number>;
}
