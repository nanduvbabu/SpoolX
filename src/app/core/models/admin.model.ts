import { UserRole } from '../enums/user-role.enum';
import { ListQuery } from './common.model';

export interface UserAccount {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly jobTitle: string;
  readonly active: boolean;
  readonly lastSignInAt?: string;
}

export interface UpdateUserDto {
  readonly role?: UserRole;
  readonly active?: boolean;
}

export interface UserFilter {
  readonly role: UserRole;
}

export type UserQuery = ListQuery<UserFilter>;

export interface OrganizationSettings {
  readonly companyName: string;
  readonly yardLocation: string;
  readonly timezone: string;
  readonly weldingRejectThresholdPercent: number;
  readonly welderExpiryWarningDays: number;
}
