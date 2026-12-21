import { describe, expect, it } from 'vitest';
import { localDateOf, pickerDateOf } from './date-field-value';

describe('date field value', () => {
  it('hands the native picker local noon of the day, away from DST and midnight edges', () => {
    const date = pickerDateOf('2026-03-29');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 2, 29, 12]);
  });

  it("reads the picked day from the device's local calendar", () => {
    expect(localDateOf(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(localDateOf(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
  });

  it('round-trips every day of a year', () => {
    for (let day = 0; day < 366; day++) {
      const date = new Date(2028, 0, 1 + day, 12);
      const local = localDateOf(date);
      expect(localDateOf(pickerDateOf(local))).toBe(local);
    }
  });
});
