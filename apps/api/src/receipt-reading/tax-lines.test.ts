import type { ReceiptLine } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import { withoutTaxSummary } from './tax-lines';

const line = (text: string, amount: number): ReceiptLine => ({
  text,
  translation: null,
  amount,
  discount: 0,
  box: null,
  unsure: false,
});
const coffee = line('Espresso', 900);
const fish = line('Pstrąg', 6300);

describe('withoutTaxSummary', () => {
  it.each(['ΦΠΑ 13%', 'Φ.Π.Α. 24%', 'PTU A=23,00%', 'SUMA PTU', 'Sp.op.A', 'SPRZEDAŻ OPODATK. B', 'VAT 8%', 'IVA'])(
    'drops %s when the items add up to the total without it',
    (name) => {
      expect(withoutTaxSummary([coffee, fish, line(name, 537)], 7200)).toEqual([coffee, fish]);
    },
  );

  it('keeps tax that is part of the total', () => {
    const lines = [coffee, line('Sales tax', 74)];
    expect(withoutTaxSummary(lines, 974)).toBe(lines);
  });

  it('keeps a product named like a tax when the lines add up with it', () => {
    const lines = [coffee, line('Książka VAT 2027', 4000)];
    expect(withoutTaxSummary(lines, 4900)).toBe(lines);
  });

  it.each(['Ptasie mleczko', 'Iwa herbata', 'Musztarda', 'Spodnie', 'Oliwa', 'Taxi wafelek', 'Vatrushka'])(
    'never drops %s',
    (name) => {
      const lines = [coffee, line(name, 500)];
      expect(withoutTaxSummary(lines, 900)).toBe(lines);
    },
  );

  it('changes nothing when dropping tax does not explain the difference, or there is no total', () => {
    const lines = [coffee, fish, line('PTU A', 537)];
    expect(withoutTaxSummary(lines, 7000)).toBe(lines);
    expect(withoutTaxSummary(lines, null)).toBe(lines);
  });
});
