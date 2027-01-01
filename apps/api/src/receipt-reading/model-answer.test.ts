import { describe, expect, it } from 'vitest';
import { minorFromDecimal, type ModelAnswer, readingFromAnswer } from './model-answer';
import { UnreadableReceiptError } from './receipt-reader';

type ModelLine = ModelAnswer['lines'][number];

const line = (change: Partial<ModelLine> = {}): ModelLine => ({
  text: 'LAVAZZA QUAL.ORO 2',
  translation: 'kawa',
  price: '11.12',
  discount: null,
  bbox_2d: [100, 270, 760, 300],
  unsure: false,
  ...change,
});
const answer = (lines: ModelLine[], change: Partial<ModelAnswer> = {}): ModelAnswer => ({
  currency: 'EUR',
  total: '11.12',
  lines,
  ...change,
});

describe('minorFromDecimal', () => {
  it.each([
    ['11.12', 2, 1112],
    ['11,12', 2, 1112],
    ['-2.84', 2, -284],
    ['2.84-', 2, -284],
    ['7', 2, 700],
    ['7.5', 2, 750],
    ['1200', 0, 1200],
    ['1200.00', 0, 1200],
    ['1.234', 3, 1234],
    ['0.00', 2, 0],
    ['-0.00', 2, 0],
  ])('reads %s with %i digits as %i', (text, digits, minor) => {
    expect(minorFromDecimal(text, digits)).toBe(minor);
  });

  it.each(['', 'abc', '1.234', '1.234,56', '€5', '12345678901'])('refuses %j in a currency with cents', (text) => {
    expect(minorFromDecimal(text, 2)).toBeNull();
  });
});

describe('readingFromAnswer', () => {
  it('turns prices into minor units and boxes into fractions of the photo', () => {
    expect(readingFromAnswer(answer([line()]), 'PLN')).toEqual({
      currency: 'EUR',
      total: 1112,
      lines: [
        {
          text: 'LAVAZZA QUAL.ORO 2',
          translation: 'kawa',
          amount: 1112,
          discount: 0,
          box: { x: 0.1, y: 0.27, width: expect.closeTo(0.66), height: expect.closeTo(0.03) },
          unsure: false,
        },
      ],
    });
  });

  it.each(['2.84', '-2.84'])('takes a discount written as %s off the price', (discount) => {
    expect(readingFromAnswer(answer([line({ discount })]), 'EUR').lines).toMatchObject([
      { amount: 828, discount: -284 },
    ]);
  });

  it('takes a discount listed as a line of its own off the line above', () => {
    const reading = readingFromAnswer(answer([line(), line({ text: 'SCONTO', price: '-2.84' })]), 'EUR');
    expect(reading.lines).toMatchObject([{ text: 'LAVAZZA QUAL.ORO 2', amount: 828, discount: -284 }]);
  });

  it('ignores a discount that would leave nothing to pay', () => {
    expect(readingFromAnswer(answer([line({ discount: '20.00' })]), 'EUR').lines).toMatchObject([
      { amount: 1112, discount: 0 },
    ]);
  });

  it('drops lines without a usable price', () => {
    const reading = readingFromAnswer(answer([line({ price: '?' }), line({ price: '0.00' }), line()]), 'EUR');
    expect(reading.lines).toHaveLength(1);
  });

  it.each([[[]], [[1, 2, 3]], [[500, 500, 500, 600]], [[700, 100, 200, 300]]])(
    'keeps a line whose box %j is unusable, without a place',
    (bbox_2d) => {
      expect(readingFromAnswer(answer([line({ bbox_2d })]), 'EUR').lines[0]?.box).toBeNull();
    },
  );

  it('falls back to the entry currency and to no total', () => {
    const reading = readingFromAnswer(answer([line()], { currency: 'euro', total: null }), 'PLN');
    expect(reading).toMatchObject({ currency: 'PLN', total: null });
  });

  it('refuses a photo without lines', () => {
    expect(() => readingFromAnswer(answer([]), 'EUR')).toThrow(UnreadableReceiptError);
  });
});
