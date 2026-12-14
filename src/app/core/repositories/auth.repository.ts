import { Observable } from 'rxjs';
import { LoginCredentials, User } from '../models/user.model';

export abstract class AuthRepository {
  abstract signIn(credentials: LoginCredentials): Observable<User>;
  abstract signOut(): Observable<void>;
}
