import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import { CreateShipmentDto, ShipmentQuery, ShipmentRow } from '../models/shipment.model';
import { Spool } from '../models/spool.model';

export abstract class ShipmentRepository {
  abstract list(query: ShipmentQuery): Observable<Page<ShipmentRow>>;
  abstract getById(id: string): Observable<ShipmentRow>;
  abstract listSpools(id: string): Observable<readonly Spool[]>;
  /** Packed spools of a project that are not on another open shipment. */
  abstract packedSpools(projectId: string): Observable<readonly Spool[]>;
  abstract create(dto: CreateShipmentDto): Observable<ShipmentRow>;
  /** Moves to the next status. Dispatching marks every spool dispatched. */
  abstract advance(id: string): Observable<ShipmentRow>;
}
