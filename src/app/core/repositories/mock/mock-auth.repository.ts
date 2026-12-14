import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DEMO_PASSWORD } from '../../constants/app.constants';
import { MESSAGES } from '../../constants/messages.constants';
import { MOCK_USERS } from '../../mock-data/users.mock';
import { AppError } from '../../models/common.model';
import { LoginCredentials, User } from '../../models/user.model';
import { AuthRepository } from '../auth.repository';
import { withLatency } from './mock-latency';

@Injectable()
export class MockAuthRepository extends AuthRepository {
  signIn(credentials: LoginCredentials): Observable<User> {
    return withLatency(() => {
      const email = credentials.email.trim().toLowerCase();
      const user = MOCK_USERS.find((u) => u.email === email);
      if (!user || credentials.password !== DEMO_PASSWORD) {
        throw {
          code: 'UNAUTHORIZED',
          message: MESSAGES.auth.invalidCredentials,
        } satisfies AppError;
      }
      return user;
    });
  }

  signOut(): Observable<void> {
    return withLatency(() => undefined);
  }
}
