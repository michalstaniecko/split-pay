import type { ReceiptLine } from '@split-pay/shared';

const TAX_NAME =
  /(?<!\p{L})(?:ptu|vat|podatek|tax|ΦΠΑ|Φ\.Π\.Α|tva|iva|i\.v\.a|mwst|ust|dph|áfa|afa|btw|moms|pdv|ддс|пдв|ндс)(?!\p{L})/iu;
const POLISH_TAXED_SALES = /^(?:sp\.?\s*op|sprzeda[żz]\s+opod)/iu;

const isNamedLikeTax = ({ text }: ReceiptLine) => TAX_NAME.test(text) || POLISH_TAXED_SALES.test(text);
const sumOf = (lines: readonly ReceiptLine[]) => lines.reduce((sum, line) => sum + line.amount, 0);

/**
 * `lines` without the tax summary the model sometimes lists as items. A name
 * alone proves nothing (a product can be called "Tax", and in the US tax is
 * added to the prices), so they go only when the rest adds up to the total exactly.
 */
export function withoutTaxSummary(lines: ReceiptLine[], total: number | null): ReceiptLine[] {
  if (total === null || sumOf(lines) === total) return lines;
  const items = lines.filter((line) => !isNamedLikeTax(line));
  return sumOf(items) === total ? items : lines;
}
