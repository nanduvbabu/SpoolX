import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import { SurfaceQuery, SurfaceRow, UpdateSurfaceDto } from '../models/surface.model';

export abstract class SurfaceRepository {
  abstract list(query: SurfaceQuery): Observable<Page<SurfaceRow>>;
  /** Completing treatment moves the spool on to final QC. */
  abstract update(id: string, dto: UpdateSurfaceDto): Observable<SurfaceRow>;
}
