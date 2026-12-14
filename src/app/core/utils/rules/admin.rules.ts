import { MESSAGES } from '../../constants/messages.constants';
import { UpdateUserDto, UserAccount } from '../../models/admin.model';
import { RuleResult } from '../../models/common.model';

/** Users cannot lock themselves out by deactivating their own account. */
export function canUpdateUser(
  target: Pick<UserAccount, 'email'>,
  dto: Pick<UpdateUserDto, 'active'>,
  currentUserEmail: string | undefined,
): RuleResult {
  if (
    dto.active === false &&
    currentUserEmail !== undefined &&
    target.email.toLowerCase() === currentUserEmail.toLowerCase()
  ) {
    return { allowed: false, reason: MESSAGES.admin.cannotDeactivateSelf };
  }
  return { allowed: true };
}
