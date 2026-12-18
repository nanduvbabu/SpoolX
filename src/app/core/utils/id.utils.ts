export function generateId(): string {
  return crypto.randomUUID();
}

/**
 * The next code in a series, keeping zero padding: SP-2401-009 → SP-2401-010.
 * A code that does not end in a number gets "-2".
 */
export function nextInSeries(code: string): string {
  const match = /^(.*?)(\d+)$/.exec(code.trim());
  if (!match) {
    return code.trim() ? `${code.trim()}-2` : '';
  }
  const [, prefix = '', digits = ''] = match;
  const next = String(Number(digits) + 1).padStart(digits.length, '0');
  return `${prefix}${next}`;
}
