import { describe, expect, it } from 'vitest';
import { createFormatters } from './formatters';

// Intl separates groups with (narrow) no-break spaces; normalise them.
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('createFormatters', () => {
  it('formats amounts for display and, for screen readers, with the currency name spelled out', () => {
    expect(plain(createFormatters('pl').amount(4_550, 'PLN'))).toBe('45,50 zł');
    expect(plain(createFormatters('pl').spokenAmount(4_550, 'PLN'))).toBe('45,50 złotego polskiego');
    expect(createFormatters('en').spokenAmount(2_000, 'EUR')).toBe('20.00 euros');
  });

  it("formats a timestamp's calendar day in the device's time zone", () => {
    // Local midnight-ish and late evening: the UTC day differs from the local one in any zone but UTC.
    const early = new Date(2026, 10, 23, 0, 30).toISOString();
    const late = new Date(2026, 10, 23, 23, 30).toISOString();
    expect(createFormatters('pl').day(early)).toBe('23 listopada 2026');
    expect(createFormatters('pl').day(late)).toBe('23 listopada 2026');
    expect(createFormatters('en').day(late)).toBe('November 23, 2026');
  });
});
