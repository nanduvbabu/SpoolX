import { nextInSeries } from './id.utils';

describe('nextInSeries', () => {
  it('increments the trailing number and keeps its padding', () => {
    expect(nextInSeries('SP-2401-009')).toBe('SP-2401-010');
    expect(nextInSeries('BX-7')).toBe('BX-8');
    expect(nextInSeries('ST-99')).toBe('ST-100');
  });

  it('starts a series for a code without a trailing number', () => {
    expect(nextInSeries('HR-A')).toBe('HR-A-2');
    expect(nextInSeries('  ')).toBe('');
  });
});
