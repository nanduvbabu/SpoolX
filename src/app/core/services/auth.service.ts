import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { STORAGE_KEYS } from '../constants/app.constants';
import { UserRole } from '../enums/user-role.enum';
import { LoginCredentials, User } from '../models/user.model';
import { AuthRepository } from '../repositories/auth.repository';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly repository = inject(AuthRepository);
  private readonly currentUser = signal<User | null>(this.restore());

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly role = computed(() => this.currentUser()?.role ?? null);

  signIn(credentials: LoginCredentials, remember: boolean): Observable<User> {
    return this.repository.signIn(credentials).pipe(
      tap((user) => {
        this.persist(user, remember);
        this.currentUser.set(user);
      }),
    );
  }

  signOut(): Observable<void> {
    return this.repository.signOut().pipe(
      tap(() => {
        localStorage.removeItem(STORAGE_KEYS.session);
        sessionStorage.removeItem(STORAGE_KEYS.session);
        this.currentUser.set(null);
      }),
    );
  }

  /** Demo only: view the app as another role without signing in again. */
  switchRole(role: UserRole): void {
    const user = this.currentUser();
    if (!user) {
      return;
    }
    const updated = { ...user, role };
    this.persist(updated, localStorage.getItem(STORAGE_KEYS.session) !== null);
    this.currentUser.set(updated);
  }

  private persist(user: User, remember: boolean): void {
    const storage = remember ? localStorage : sessionStorage;
    (remember ? sessionStorage : localStorage).removeItem(STORAGE_KEYS.session);
    storage.setItem(STORAGE_KEYS.session, JSON.stringify(user));
  }

  private restore(): User | null {
    const raw =
      localStorage.getItem(STORAGE_KEYS.session) ?? sessionStorage.getItem(STORAGE_KEYS.session);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }
}
