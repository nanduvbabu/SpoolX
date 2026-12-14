import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MESSAGES } from '../../constants/messages.constants';
import {
  OrganizationSettings,
  UpdateUserDto,
  UserAccount,
  UserQuery,
} from '../../models/admin.model';
import { Page } from '../../models/common.model';
import { applyListQuery } from '../../utils/list-query.utils';
import { UserRepository } from '../user.repository';
import { withLatency } from './mock-latency';
import { fail, MockDb } from './mock-db';

@Injectable()
export class MockUserRepository extends UserRepository {
  private readonly db = inject(MockDb);

  list(query: UserQuery): Observable<Page<UserAccount>> {
    return withLatency(() =>
      applyListQuery(this.db.users, query, ['fullName', 'email', 'jobTitle']),
    );
  }

  update(id: string, dto: UpdateUserDto): Observable<UserAccount> {
    return withLatency(() => {
      const current =
        this.db.users.find((u) => u.id === id) ?? fail('NOT_FOUND', MESSAGES.common.genericError);
      const updated = { ...current, ...dto };
      this.db.users = this.db.users.map((u) => (u.id === id ? updated : u));
      return updated;
    });
  }

  getSettings(): Observable<OrganizationSettings> {
    return withLatency(() => this.db.settings);
  }

  saveSettings(settings: OrganizationSettings): Observable<OrganizationSettings> {
    return withLatency(() => (this.db.settings = { ...settings }));
  }
}
