import { DEMO_ACCOUNT_HANDLES, demoEmail } from '../constants/app.constants';
import { UserRole } from '../enums/user-role.enum';
import { User } from '../models/user.model';
import { MOCK_ORG_ID } from './seed-random';

const user = (id: string, fullName: string, role: UserRole, jobTitle: string): User => ({
  id,
  organizationId: MOCK_ORG_ID,
  fullName,
  role,
  jobTitle,
  email: demoEmail(DEMO_ACCOUNT_HANDLES[role]),
});

export const MOCK_USERS: readonly User[] = [
  user('u-0001', 'Aisha Rahman', UserRole.Admin, 'Systems administrator'),
  user('u-0002', 'Rajesh Menon', UserRole.Manager, 'Fabrication manager'),
  user('u-0003', 'Imran Qureshi', UserRole.StoreKeeper, 'Store keeper'),
  user('u-0004', 'Joseph Mathew', UserRole.Foreman, 'Fabrication foreman'),
  user('u-0005', 'Fatima Al Suwaidi', UserRole.QcInspector, 'QC inspector (CSWIP 3.1)'),
  user('u-0006', 'Daniel Okafor', UserRole.Dispatch, 'Logistics coordinator'),
  user('u-0007', 'Priya Nair', UserRole.DocumentController, 'Document controller'),
  user('u-0008', 'Omar Haddad', UserRole.ThirdPartyInspector, 'Third-party inspector'),
  user('u-0009', 'Layla Karim', UserRole.Client, 'Client representative'),
];
