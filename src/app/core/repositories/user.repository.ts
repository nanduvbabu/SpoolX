import { Observable } from 'rxjs';
import { OrganizationSettings, UpdateUserDto, UserAccount, UserQuery } from '../models/admin.model';
import { Page } from '../models/common.model';

export abstract class UserRepository {
  abstract list(query: UserQuery): Observable<Page<UserAccount>>;
  abstract update(id: string, dto: UpdateUserDto): Observable<UserAccount>;
  abstract getSettings(): Observable<OrganizationSettings>;
  abstract saveSettings(settings: OrganizationSettings): Observable<OrganizationSettings>;
}
