import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import {
  CreateNcrDto,
  NcrQuery,
  NcrRow,
  NdtQuery,
  NdtResultOutcome,
  NdtRow,
  RecordNdtResultDto,
} from '../models/quality.model';

export abstract class QualityRepository {
  abstract listNdt(query: NdtQuery): Observable<Page<NdtRow>>;
  abstract recordNdt(id: string, dto: RecordNdtResultDto): Observable<NdtResultOutcome>;
  abstract listNcrs(query: NcrQuery): Observable<Page<NcrRow>>;
  abstract createNcr(dto: CreateNcrDto): Observable<NcrRow>;
  abstract closeNcr(id: string, correctiveAction: string): Observable<NcrRow>;
}
