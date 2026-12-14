import { describe, expect, it } from 'vitest';
import { canUpdateUser } from './admin.rules';

describe('canUpdateUser', () => {
  const target = { email: 'manager@spoolx.demo' };

  it('blocks deactivating your own account', () => {
    expect(canUpdateUser(target, { active: false }, 'Manager@spoolx.demo').allowed).toBe(false);
  });

  it('allows deactivating someone else and editing yourself otherwise', () => {
    expect(canUpdateUser(target, { active: false }, 'admin@spoolx.demo').allowed).toBe(true);
    expect(canUpdateUser(target, { active: true }, 'manager@spoolx.demo').allowed).toBe(true);
  });
});
