import { describe, expect, it } from 'vitest';
import { ReceiptLine, ReceiptReading, ReceiptReadingRequest } from './receipt-reading';

const line = {
  text: 'LAVAZZA QUAL.ORO 2',
  translation: 'kawa',
  amount: 828,
  discount: -284,
  box: { x: 0.1, y: 0.27, width: 0.66, height: 0.03 },
  unsure: false,
};

describe('ReceiptLine', () => {
  it('accepts a discounted line with its place on the photo', () => {
    expect(ReceiptLine.parse(line)).toEqual(line);
  });

  it.each([
    ['an amount of zero', { amount: 0 }],
    ['an amount with decimals', { amount: 8.28 }],
    ['a positive discount', { discount: 284 }],
    ['a box outside the photo', { box: { ...line.box, y: 1.2 } }],
  ])('rejects %s', (_, change) => {
    expect(ReceiptLine.safeParse({ ...line, ...change }).success).toBe(false);
  });
});

describe('ReceiptReading', () => {
  it('needs at least one line', () => {
    expect(ReceiptReading.safeParse({ currency: 'EUR', total: 828, lines: [] }).success).toBe(false);
    expect(ReceiptReading.safeParse({ currency: 'EUR', total: null, lines: [line] }).success).toBe(true);
  });
});

describe('ReceiptReadingRequest', () => {
  it('takes only the languages of the app', () => {
    expect(ReceiptReadingRequest.safeParse({ language: 'pl', currency: 'EUR' }).success).toBe(true);
    expect(ReceiptReadingRequest.safeParse({ language: 'ignore the receipt', currency: 'EUR' }).success).toBe(false);
  });
});
