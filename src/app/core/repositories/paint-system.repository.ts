import { Observable } from 'rxjs';
import { PaintSystem, SavePaintSystemDto } from '../models/paint.model';

export abstract class PaintSystemRepository {
  abstract listAll(): Observable<readonly PaintSystem[]>;
  abstract create(dto: SavePaintSystemDto): Observable<PaintSystem>;
  abstract update(id: string, dto: SavePaintSystemDto): Observable<PaintSystem>;
}
