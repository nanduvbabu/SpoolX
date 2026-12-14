import { UserRole } from '../enums/user-role.enum';

export interface User {
  readonly id: string;
  readonly organizationId: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly jobTitle: string;
}

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}
