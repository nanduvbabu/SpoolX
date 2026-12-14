import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import {
  CreateWelderDto,
  UpdateWelderDto,
  Welder,
  WelderQuery,
  WelderStats,
  Wps,
} from '../models/welding.model';

export abstract class WelderRepository {
  abstract list(query: WelderQuery): Observable<Page<Welder>>;
  abstract listAll(): Observable<readonly Welder[]>;
  abstract getById(id: string): Observable<Welder>;
  abstract create(dto: CreateWelderDto): Observable<Welder>;
  abstract update(id: string, dto: UpdateWelderDto): Observable<Welder>;
  abstract stats(): Observable<readonly WelderStats[]>;
  abstract listWps(): Observable<readonly Wps[]>;
}
