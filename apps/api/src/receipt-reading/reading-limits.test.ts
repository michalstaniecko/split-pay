import { describe, expect, it } from 'vitest';
import { defaultReadingLimits, readingLimitsFromEnv } from './reading-limits';

describe('readingLimitsFromEnv', () => {
  it('uses the defaults for unset and empty variables', () => {
    expect(readingLimitsFromEnv({ RECEIPT_READINGS_TOTAL: ' ' })).toEqual(defaultReadingLimits);
  });

  it('reads both limits; 0 stops reading', () => {
    expect(readingLimitsFromEnv({ RECEIPT_READINGS_PER_ACCOUNT: '5', RECEIPT_READINGS_TOTAL: '0' })).toEqual({
      perAccount: 5,
      total: 0,
    });
  });

  it.each(['-1', '2.5', 'unlimited'])('refuses %s, naming the variable', (value) => {
    expect(() => readingLimitsFromEnv({ RECEIPT_READINGS_TOTAL: value })).toThrow('RECEIPT_READINGS_TOTAL');
  });
});
