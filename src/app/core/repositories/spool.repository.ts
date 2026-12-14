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
}
