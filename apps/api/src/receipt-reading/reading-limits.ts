import { RECEIPT_READING_LIMITS } from '@split-pay/shared';

/** How many receipt readings are allowed in any 24 hours. 0 stops reading. */
export interface ReadingLimits {
  perAccount: number;
  /** All accounts together: the most the provider can cost in a day, however many accounts are made. */
  total: number;
}

export const defaultReadingLimits: ReadingLimits = {
  perAccount: RECEIPT_READING_LIMITS.maxPerDay,
  total: RECEIPT_READING_LIMITS.maxPerDayInTotal,
};

/**
 * `RECEIPT_READINGS_PER_ACCOUNT` and `RECEIPT_READINGS_TOTAL`, the defaults when
 * unset. Throws, naming the variable, on anything but a whole number: a typo must
 * not lift the limit.
 */
export function readingLimitsFromEnv(env: Record<string, string | undefined>): ReadingLimits {
  const read = (name: string, fallback: number): number => {
    const value = env[name]?.trim();
    if (!value) return fallback;
    if (!/^\d{1,7}$/.test(value)) throw new Error(`${name} must be a whole number of readings a day`);
    return Number(value);
  };
  return {
    perAccount: read('RECEIPT_READINGS_PER_ACCOUNT', defaultReadingLimits.perAccount),
    total: read('RECEIPT_READINGS_TOTAL', defaultReadingLimits.total),
  };
}
