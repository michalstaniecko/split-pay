import type { LocalDate } from '@split-pay/shared';

const pad = (n: number) => String(n).padStart(2, '0');

/** The day a native picker returned, read from the device's local calendar. */
export function localDateOf(date: Date): LocalDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The `Date` a native picker shows for a calendar day. Local noon, because the
 * pickers work in the device's time zone and midnight can fall into a DST gap.
 */
export function pickerDateOf(date: LocalDate): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day, 12);
}
