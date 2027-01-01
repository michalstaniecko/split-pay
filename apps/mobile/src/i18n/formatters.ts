import {
  type CurrencyCode,
  formatAmount,
  formatDate,
  formatDateWithWeekday,
  formatDayParts,
  type LocalDate,
  type MinorAmount,
} from '@split-pay/shared';

/** Amount and date formatting bound to `locale`; in components use `useFormatters()`. */
export function createFormatters(locale: string) {
  return {
    /** Minor units in (ADR-0003), localised currency string out. */
    amount: (amount: MinorAmount, currency: CurrencyCode) => formatAmount(amount, currency, locale),
    /** For screen readers: the currency name spelled out, e.g. "45,50 złotego polskiego". */
    spokenAmount: (amount: MinorAmount, currency: CurrencyCode) =>
      formatAmount(amount, currency, locale, { currencyDisplay: 'name' }),
    count: (value: number) => new Intl.NumberFormat(locale).format(value),
    date: (date: LocalDate) => formatDate(date, locale),
    /** With the short weekday, e.g. "czw., 17 gru 2026". */
    dateWithWeekday: (date: LocalDate) => formatDateWithWeekday(date, locale),
    /** Short weekday, day of month and month, e.g. `{ weekday: 'pon.', day: '23', month: 'lis' }`. */
    dayParts: (date: LocalDate) => formatDayParts(date, locale),
    /** The calendar day of an ISO timestamp in the device's time zone, e.g. "23 listopada 2026". */
    day: (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(iso)),
    /** An ISO timestamp in the device's time zone, e.g. "23 lis 2026, 14:05". */
    dateTime: (iso: string) =>
      new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)),
  };
}

export type Formatters = ReturnType<typeof createFormatters>;
