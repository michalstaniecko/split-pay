import * as fc from 'fast-check';
import { Entry, type MemberAmount, type Split } from '../src/model';
import { expense, income, settlement, uuid } from '../src/test-fixtures';

export const BASE_CURRENCY = 'PLN';

/** Five members is enough to exercise every pairing and rounding tie; ids sort in this order. */
export const MEMBER_IDS = [1, 2, 3, 4, 5].map(uuid);

const memberSubset = fc.subarray(MEMBER_IDS, { minLength: 1 });

/**
 * Entry currencies with their minor-unit digits differing from PLN (JPY 0, KWD 3),
 * so conversion rounding is exercised in both directions.
 */
const currencyWithRate = fc.oneof(
  fc.constant({ currency: BASE_CURRENCY, rateToBase: '1' }),
  fc.record({
    currency: fc.constantFrom('EUR', 'JPY', 'KWD'),
    rateToBase: fc
      // Whole part 0 half the time: rates below 1 (JPY, HUF, IDR → PLN) round small amounts to zero.
      .tuple(fc.oneof(fc.constant(0), fc.integer({ min: 0, max: 50 })), fc.integer({ min: 0, max: 9999 }))
      .filter(([int, frac]) => int > 0 || frac > 0)
      .map(([int, frac]) => `${int}.${frac.toString().padStart(4, '0')}`),
  }),
);

/** Splits `amount` into `ids.length` positive parts, one per id. */
function positivePartition(amount: number, ids: readonly string[]): fc.Arbitrary<MemberAmount[]> {
  if (ids.length === 1) return fc.constant([{ memberId: ids[0]!, amount }]);
  return fc
    .uniqueArray(fc.integer({ min: 1, max: amount - 1 }), {
      minLength: ids.length - 1,
      maxLength: ids.length - 1,
    })
    .map((cuts) => {
      const bounds = [0, ...cuts.sort((a, b) => a - b), amount];
      return ids.map((memberId, i) => ({ memberId, amount: bounds[i + 1]! - bounds[i]! }));
    });
}

/** Small amounts are as likely as large ones: rounding edge cases live there. */
const entryAmount = fc.oneof(fc.integer({ min: 1, max: 100 }), fc.integer({ min: 1, max: 1_000_000 }));

/** An amount together with distinct holders who each hold a positive part of it. */
const amountWithHolders = fc
  .tuple(memberSubset, entryAmount)
  .filter(([ids, amount]) => amount >= ids.length)
  .chain(([ids, amount]) => positivePartition(amount, ids).map((holders) => ({ amount, holders })));

function splitFor(amount: number): fc.Arbitrary<Split> {
  const equal = memberSubset.map((memberIds): Split => ({ mode: 'equal', memberIds }));
  const shares = memberSubset.chain((ids) =>
    fc
      .array(fc.integer({ min: 1, max: 1000 }), { minLength: ids.length, maxLength: ids.length })
      .map((ws): Split => ({ mode: 'shares', weights: ids.map((memberId, i) => ({ memberId, weight: ws[i]! })) })),
  );
  const exact = memberSubset
    .filter((ids) => amount >= ids.length)
    .chain((ids) => positivePartition(amount, ids).map((amounts): Split => ({ mode: 'exact', amounts })));
  const commonPlusPersonal = fc
    .tuple(memberSubset, memberSubset, fc.integer({ min: 1, max: amount }))
    .chain(([personalIds, commonMemberIds, personalTotal]) =>
      personalTotal < personalIds.length
        ? fc.constant(null)
        : positivePartition(personalTotal, personalIds).map(
            (personal): Split => ({ mode: 'commonPlusPersonal', commonMemberIds, personal }),
          ),
    )
    .filter((split): split is Split => split !== null);
  return fc.oneof(equal, shares, exact, commonPlusPersonal);
}

const deletedAt = fc.option(fc.constant('2026-07-15T10:00:00Z'), { freq: 8 });

const expenseOrIncome = fc
  .tuple(fc.boolean(), amountWithHolders, currencyWithRate, deletedAt)
  .chain(([isExpense, { amount, holders }, money, deleted]) =>
    splitFor(amount).map((split): Entry => {
      const fields = { amount, split, ...money, deletedAt: deleted };
      return isExpense ? expense({ ...fields, payers: holders }) : income({ ...fields, recipients: holders });
    }),
  );

const settlementEntry = fc
  .tuple(
    fc.uniqueArray(fc.constantFrom(...MEMBER_IDS), { minLength: 2, maxLength: 2 }),
    entryAmount,
    currencyWithRate,
    deletedAt,
  )
  .map(([[from, to], amount, money, deleted]): Entry =>
    settlement({ from: from!, to: to!, amount, ...money, deletedAt: deleted }),
  );

/** Only entries the `Entry` schema accepts — the same gate the API and the outbox apply. */
const validEntry = fc.oneof({ arbitrary: expenseOrIncome, weight: 4 }, { arbitrary: settlementEntry, weight: 1 }).filter(
  (entry) => Entry.safeParse(entry).success,
);

export const groupEntries = fc.array(validEntry, { minLength: 0, maxLength: 12 });
