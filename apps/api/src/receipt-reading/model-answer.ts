import {
  CurrencyCode,
  minorUnitDigits,
  RECEIPT_READING_LIMITS,
  type ReceiptBox,
  type ReceiptLine,
  type ReceiptReading,
} from '@split-pay/shared';
import { z } from 'zod';
import { UnreadableReceiptError } from './receipt-reader';
import { withoutTaxSummary } from './tax-lines';

/**
 * What the vision model is asked to answer with. Kept to plain types: the same
 * schema constrains the model's output, and providers support only basic JSON
 * Schema. Amounts are decimal strings, so no float ever holds money (ADR-0003).
 *
 * OVHcloud makes the model write the keys in alphabetical order, whatever the
 * order here. The names keep that order natural: the lines before the currency
 * and total, an item before its price. With `currency`, `lines`, `text` and
 * `total` the model answered without lines, or with "," for every price.
 */
export const ModelAnswer = z.object({
  lines: z.array(
    z.object({
      item: z.string(),
      item_translation: z.string().nullable(),
      price: z.string(),
      price_discount: z.string().nullable(),
      row_bbox_2d: z.array(z.number()).length(4),
      unsure: z.boolean(),
    }),
  ),
  printed_currency: z.string().nullable(),
  printed_total: z.string().nullable(),
});
export type ModelAnswer = z.infer<typeof ModelAnswer>;
type ModelLine = ModelAnswer['lines'][number];

/** Qwen's vision models place boxes on a 1000 × 1000 grid whatever the photo's size. */
const BOX_GRID = 1000;
const MAX_TEXT_LENGTH = 120;

/** A printed amount ("11,12", "-2.84") in minor units, by string arithmetic; `null` when it isn't one. */
export function minorFromDecimal(text: string, digits: number): number | null {
  const match = /^([-−])?(\d{1,9})(?:[.,](\d+))?([-−])?$/.exec(text.replace(/\s/g, ''));
  if (!match) return null;
  const [, leadingMinus, whole = '', fraction = '', trailingMinus] = match;
  if (/[1-9]/.test(fraction.slice(digits))) return null;
  const minor = Number(`${whole}${fraction.slice(0, digits).padEnd(digits, '0')}`);
  return minor !== 0 && (leadingMinus || trailingMinus) ? -minor : minor;
}

function boxFromGrid(corners: readonly number[]): ReceiptBox | null {
  const [x1, y1, x2, y2] = corners.map((n) => Math.min(Math.max(n / BOX_GRID, 0), 1));
  if (corners.length !== 4 || x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) return null;
  return x2 > x1 && y2 > y1 ? { x: x1, y: y1, width: x2 - x1, height: y2 - y1 } : null;
}

function receiptCurrency(printed: string | null, fallback: CurrencyCode): CurrencyCode {
  const parsed = CurrencyCode.safeParse(printed?.trim().toUpperCase());
  return parsed.success ? parsed.data : fallback;
}

/** `discount` taken off `line`; the line is unchanged when that would leave nothing to pay. */
function withDiscount(line: ReceiptLine, discount: number): ReceiptLine {
  const amount = line.amount + discount;
  return amount > 0 ? { ...line, amount, discount: line.discount + discount } : line;
}

function pricedLine(line: ModelLine, price: number): ReceiptLine {
  return {
    text: line.item.trim().slice(0, MAX_TEXT_LENGTH),
    translation: line.item_translation?.trim().slice(0, MAX_TEXT_LENGTH) || null,
    amount: price,
    discount: 0,
    box: boxFromGrid(line.row_bbox_2d),
    unsure: line.unsure,
  };
}

/**
 * The model's answer as a reading the app can trust to be well formed: amounts
 * in minor units, discounts taken off (also one the model listed as a line of
 * its own, which belongs to the line above), boxes as fractions. Lines without
 * a usable price are dropped; the app then shows that the lines miss the total.
 */
export function readingFromAnswer(answer: ModelAnswer, fallbackCurrency: CurrencyCode): ReceiptReading {
  const currency = receiptCurrency(answer.printed_currency, fallbackCurrency);
  const digits = minorUnitDigits(currency);
  const lines: ReceiptLine[] = [];
  for (const line of answer.lines) {
    const price = minorFromDecimal(line.price, digits);
    if (price === null || price === 0) continue;
    if (price < 0) {
      const above = lines.pop();
      if (above) lines.push(withDiscount(above, price));
      continue;
    }
    const discount = line.price_discount === null ? null : minorFromDecimal(line.price_discount, digits);
    lines.push(withDiscount(pricedLine(line, price), -Math.abs(discount ?? 0) || 0));
  }
  if (answer.lines.length === 0) throw new UnreadableReceiptError();
  if (lines.length === 0) throw new Error('The model listed receipt lines without a single usable price');
  const printedTotal = answer.printed_total === null ? null : minorFromDecimal(answer.printed_total, digits);
  const total = printedTotal !== null && printedTotal > 0 ? printedTotal : null;
  return {
    currency,
    total,
    lines: withoutTaxSummary(lines, total).slice(0, RECEIPT_READING_LIMITS.maxLines),
  };
}
