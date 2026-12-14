import { describe, expect, it } from 'vitest';
import { fieldErrorMessage } from './field-error-message';

describe('fieldErrorMessage', () => {
  it('returns nothing without errors', () => {
    expect(fieldErrorMessage(null, 'Email')).toBe('');
  });

  it('maps standard validator errors', () => {
    expect(fieldErrorMessage({ required: true }, 'Email')).toBe('Email is required.');
    expect(fieldErrorMessage({ min: { min: 1, actual: 0 } }, 'Joints')).toBe(
      'Joints must be at least 1.',
    );
    expect(fieldErrorMessage({ pattern: {} }, 'Spool no.', 'SP-1042-01')).toContain('SP-1042-01');
  });
});
