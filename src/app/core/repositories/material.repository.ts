import { Observable } from 'rxjs';
import { HeatStatus } from '../enums/material.enums';
import { Page } from '../models/common.model';
import {
  HeatKey,
  HeatNumber,
  HeatQuery,
  IssueMaterialDto,
  MaterialIssueRow,
  ReceiveMaterialDto,
} from '../models/material.model';
import { Spool } from '../models/spool.model';

export abstract class MaterialRepository {
  abstract list(query: HeatQuery): Observable<Page<HeatNumber>>;
  abstract getById(id: string): Observable<HeatNumber>;
  abstract receive(dto: ReceiveMaterialDto): Observable<HeatNumber>;
  abstract setStatus(id: string, status: HeatStatus): Observable<HeatNumber>;
  abstract listIssues(heatId: string): Observable<readonly MaterialIssueRow[]>;
  /** Spools of the same project and grade that can still receive material. */
  abstract eligibleSpools(heatId: string): Observable<readonly Spool[]>;
  /** Issues material to a spool. Enforces rule 1 and moves the spool to "material issued". */
  abstract issue(heatId: string, dto: IssueMaterialDto): Observable<HeatNumber>;
  /** Every registered heat number with its project, so an import can flag duplicates. */
  abstract listHeatKeys(): Observable<readonly HeatKey[]>;
  /** Receives many heats at once. All or nothing on duplicates. Returns how many were added. */
  abstract receiveMany(dtos: readonly ReceiveMaterialDto[]): Observable<number>;
}
