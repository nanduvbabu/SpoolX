import { Observable } from 'rxjs';
import { Page } from '../models/common.model';
import { WeldJoint } from '../models/weld-joint.model';
import { LogWeldDto, WeldLogEntry, WeldLogQuery } from '../models/welding.model';

export abstract class WeldJointRepository {
  abstract listBySpool(spoolId: string): Observable<readonly WeldJoint[]>;
  abstract list(query: WeldLogQuery): Observable<Page<WeldLogEntry>>;
  abstract listByWelder(welderCode: string): Observable<readonly WeldLogEntry[]>;
  /** Records a weld. Enforces fit-up, welder and WPS rules. */
  abstract logWeld(jointId: string, dto: LogWeldDto): Observable<WeldLogEntry>;
}
