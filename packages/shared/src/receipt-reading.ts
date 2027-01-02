import { z } from 'zod';
import { CurrencyCode, MinorAmount, PositiveMinorAmount } from './money';

/**
 * Receipt reading (ADR-0036): a vision model proposes the lines of a receipt
 * photo, people check them and assign them to members. Nothing read is stored.
 */
export const RECEIPT_READING_LIMITS = {
  /** Readings per account in any 24 hours, unless the API is configured otherwise; each one costs money at the provider. */
  maxPerDay: 20,
  /** Readings of all accounts together in any 24 hours, unless the API is configured otherwise. */
  maxPerDayInTotal: 500,
  /** Lines kept from one receipt. */
  maxLines: 150,
} as const;

/** Languages the lines are translated into: the app's UI languages. */
export const ReceiptReadingLanguage = z.enum(['pl', 'en']);
export type ReceiptReadingLanguage = z.infer<typeof ReceiptReadingLanguage>;

export const ReceiptReadingRequest = z.object({
  language: ReceiptReadingLanguage,
  /** The entry's currency, assumed when the receipt names none. */
  currency: CurrencyCode,
});
export type ReceiptReadingRequest = z.infer<typeof ReceiptReadingRequest>;

const Fraction = z.number().min(0).max(1);

/** Where a line is on the photo, as fractions of its width and height from the top left corner. */
export const ReceiptBox = z.object({ x: Fraction, y: Fraction, width: Fraction, height: Fraction });
export type ReceiptBox = z.infer<typeof ReceiptBox>;

export const ReceiptLine = z.object({
  /** As printed. */
  text: z.string(),
  /** In the requested language; `null` when the reader gave none. */
  translation: z.string().nullable(),
  /** To pay for this line, after its discount. */
  amount: PositiveMinorAmount,
  /** Already taken off `amount`; zero or negative. */
  discount: MinorAmount.refine((n) => n <= 0, 'A discount is never positive'),
  /** `null` when the reader did not find the place. */
  box: ReceiptBox.nullable(),
  /** The reader had trouble with the amount. */
  unsure: z.boolean(),
});
export type ReceiptLine = z.infer<typeof ReceiptLine>;

export const ReceiptReading = z.object({
  currency: CurrencyCode,
  /** The total printed on the receipt; `null` when not found. */
  total: PositiveMinorAmount.nullable(),
  lines: z.array(ReceiptLine).min(1),
});
export type ReceiptReading = z.infer<typeof ReceiptReading>;

/** Error codes of the reading route; the app shows them translated. */
export type ReceiptReadingError =
  | 'receipt_reading_unavailable'
  | 'premium_required'
  | 'daily_reading_limit'
  | 'total_reading_limit'
  | 'receipt_unreadable'
  | 'receipt_reading_failed';
