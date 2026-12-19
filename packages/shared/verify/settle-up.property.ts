import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { computeBalances, type Transfer } from '../src/ledger';
import { allocate } from '../src/money';
import type { Entry } from '../src/model';
import { settleUp } from '../src/settle-up';
import { BASE_CURRENCY, groupEntries, MEMBER_IDS } from './entry-arbitraries';
import { describeEntries, settleUpStory } from './story';

const NUM_RUNS = Number(process.env.VERIFY_NUM_RUNS ?? 3000);
const SEED = process.env.VERIFY_SEED === undefined ? undefined : Number(process.env.VERIFY_SEED);
const check = <Ts>(property: fc.Property<Ts>) =>
  fc.assert(property, { numRuns: NUM_RUNS, ...(SEED === undefined ? {} : { seed: SEED }) });

const sum = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);

/** Balances after every member pays the suggested transfers (paying lowers the debtor's debt). */
function afterPaying(balances: ReadonlyMap<string, number>, transfers: readonly Transfer[]): Map<string, number> {
  const after = new Map(balances);
  for (const t of transfers) {
    after.set(t.from, (after.get(t.from) ?? 0) + t.amount);
    after.set(t.to, (after.get(t.to) ?? 0) - t.amount);
  }
  return after;
}

const nonZero = (balances: ReadonlyMap<string, number>) => [...balances].filter(([, amount]) => amount !== 0);

describe('allocate', () => {
  it('splits any amount into shares that add up to exactly that amount, each within one minor unit of its exact share', async () => {
    const weights = fc.uniqueArray(
      fc.record({ memberId: fc.constantFrom(...MEMBER_IDS), weight: fc.integer({ min: 0, max: 1000 }) }),
      { minLength: 1, maxLength: MEMBER_IDS.length, selector: (s) => s.memberId },
    );
    await check(
      fc.property(
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        weights.filter((ws) => ws.some((w) => w.weight > 0)),
        (total, shares) => {
          const parts = allocate(total, shares);
          expect(sum(parts.map((p) => p.amount))).toBe(total);
          const weightSum = sum(shares.map((s) => s.weight));
          for (const part of parts) {
            const weight = shares.find((s) => s.memberId === part.memberId)!.weight;
            expect(Math.abs(part.amount * weightSum - total * weight)).toBeLessThan(weightSum);
          }
        },
      ),
    );
  });
});

describe('balances', () => {
  it('always add up to zero', async () => {
    await check(
      fc.property(groupEntries, (entries) => {
        expect(sum(computeBalances(entries, BASE_CURRENCY).values())).toBe(0);
      }),
    );
  });
});

describe.each([
  { mode: 'simplified', simplifyDebts: true },
  { mode: 'pairwise', simplifyDebts: false },
])('$mode settle-up', ({ simplifyDebts }) => {
  const group = { baseCurrency: BASE_CURRENCY, simplifyDebts };

  /** `null` when settle-up throws — that case is the "computes a settle-up" property's finding, not these. */
  const settleUpOrNull = (entries: readonly Entry[]) => {
    try {
      return settleUp(entries, group, MEMBER_IDS);
    } catch {
      return null;
    }
  };

  it('computes a settle-up for every group of valid entries', async () => {
    await check(
      fc.property(groupEntries, (entries) => {
        try {
          settleUp(entries, group, MEMBER_IDS);
        } catch (error) {
          throw new Error(`${describeEntries(entries)}\nsettleUp threw: ${String(error)}`);
        }
      }),
    );
  });

  it('brings every balance to exactly zero once the suggested transfers are paid', async () => {
    await check(
      fc.property(groupEntries, (entries) => {
        const balances = computeBalances(entries, BASE_CURRENCY);
        const result = settleUpOrNull(entries);
        fc.pre(result !== null);
        const { transfers } = result;
        const leftOver = nonZero(afterPaying(balances, transfers));
        if (leftOver.length > 0) throw new Error(settleUpStory(entries, balances, transfers, leftOver));
      }),
    );
  });

  it('suggests only positive transfers between two different members', async () => {
    await check(
      fc.property(groupEntries, (entries) => {
        const result = settleUpOrNull(entries);
        fc.pre(result !== null);
        for (const t of result.transfers) {
          expect(t.amount).toBeGreaterThan(0);
          expect(Number.isSafeInteger(t.amount)).toBe(true);
          expect(t.from).not.toBe(t.to);
        }
      }),
    );
  });
});

describe('simplified settle-up', () => {
  it('needs fewer transfers than members with a non-zero balance', async () => {
    await check(
      fc.property(groupEntries, (entries) => {
        const balances = computeBalances(entries, BASE_CURRENCY);
        const { transfers } = settleUp(entries, { baseCurrency: BASE_CURRENCY, simplifyDebts: true }, MEMBER_IDS);
        expect(transfers.length).toBeLessThanOrEqual(Math.max(0, nonZero(balances).length - 1));
      }),
    );
  });
});
