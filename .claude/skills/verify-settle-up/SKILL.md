---
name: verify-settle-up
description: Property-check the balance and settle-up math in packages/shared (allocate, computeBalances, simplifiedTransfers, pairwiseTransfers, settleUp) against thousands of generated groups of valid entries. Use when a change touches packages/shared/src/money.ts, split.ts, ledger.ts, settle-up.ts or the Entry/Split schema in model.ts, or when asked to verify that balances and suggested transfers add up.
---

# Verify settle-up

The balance drawer promises that **paying the suggested transfers leaves everyone at exactly 0**. If it breaks, a group that follows the app's advice still shows someone owing a few minor units (grosze, cents), or the balances screen fails to load. Hand-written tests in `src/ledger.test.ts` cover one trip. This check runs the real functions against thousands of generated groups of schema-valid entries.

## What is verified

| Property (test name) | Harm if broken | Code it covers |
| --- | --- | --- |
| `allocate` › splits any amount into shares that add up to exactly that amount, each within one minor unit of its exact share | Shares of an expense don't add up to what was paid | `allocate` in `src/money.ts` |
| balances › always add up to zero | Money appears or vanishes in the group | `computeBalances`, `entryBalanceDelta`, `entryEffect` in `src/ledger.ts`; `resolveSplit`, `mergeAllocations` in `src/split.ts`; `convert`, `convertAllocations` in `src/money.ts` |
| `simplified` / `pairwise` settle-up › computes a settle-up for every group of valid entries | Balances screen, notifications and public view throw | `settleUp` in `src/settle-up.ts`; `simplifiedTransfers`, `pairwiseTransfers` in `src/ledger.ts` |
| `simplified` / `pairwise` settle-up › brings every balance to exactly zero once the suggested transfers are paid | A group that pays as told is still not settled | same |
| `simplified` / `pairwise` settle-up › suggests only positive transfers between two different members | The drawer shows "pay 0" or "pay yourself" | same |
| simplified settle-up › needs fewer transfers than members with a non-zero balance | "Simplify debts" doesn't simplify | `simplifiedTransfers` |

**Scope and bounds.** Tool: [fast-check](https://fast-check.dev) (pinned in `packages/shared/package.json`) under Vitest. It runs on the real TypeScript, not a model. No verifier proves properties of TypeScript code, so this is generated-input testing: 3000 random cases per property, each a group of 0–12 entries among 5 members (`uuid(1..5)` from `src/test-fixtures.ts`). Entries are expenses, incomes and settlements, some deleted, in all four split modes. Base currency is PLN, entry currencies are PLN, EUR, JPY and KWD, with rates `0.0001`–`50.9999`. Amounts are 1–1 000 000 minor units, with small amounts weighted up. Each case passes `Entry.safeParse` first. A pass is strong evidence, not a proof.

**Out of scope:** other base currencies; groups larger than 5 members or 12 entries; the API and mobile code that call `settleUp` (`apps/api/src/routes/balances.ts`, `notifications.ts`, `public-view.ts`, `group-lifecycle.ts`, `apps/mobile/src/features/offline/local-group-store.ts`); `validateEntryInGroup`; `dailyTotals`, `dailyStats`, `memberShare`, `paid-back.ts`, `settle-up-summary.ts`; and whether the transfers are the ones a user would expect, beyond the properties above.

## Files

- `packages/shared/verify/settle-up.property.ts` holds the properties.
- `packages/shared/verify/entry-arbitraries.ts` generates the entries. Change it when the `Entry` or `Split` schema changes.
- `packages/shared/verify/story.ts` prints a failing case in the app's words.
- `packages/shared/verify/vitest.config.ts` keeps these out of `pnpm test`. Their file suffix is `.property.ts`, not `.test.ts`.

## Does my change touch it?

Run this from the repo root. Any output means yes:

```sh
git diff --name-only 168dd72 -- packages/shared/src/money.ts packages/shared/src/split.ts packages/shared/src/ledger.ts packages/shared/src/settle-up.ts packages/shared/src/model.ts
```

**Sync commit: `168dd72`.** This is the last commit at which someone confirmed that the arbitraries match the `Entry`/`Split` schema and that the table above names the code that exists. After a change to a covered file, first confirm the verification still describes the code. Then update this commit to the new one. Do not update it just because the check passes.

## Run it

```sh
pnpm --filter @split-pay/shared verify:settle-up
```

It takes about 2 seconds. Add `--reporter=verbose` to see every property. `VERIFY_NUM_RUNS=20000` runs a deeper search. `VERIFY_SEED=<seed>` replays a failure. fast-check prints the seed in `{ seed: …, path: … }`.

## Expected state at the sync commit

Two properties fail on known findings (below). The other seven pass. Any other failure is new.

1. **`pairwise` › brings every balance to exactly zero…** fails (#230). `pairwiseTransfers` splits each consumer's share across the payers with a separate `allocate` per consumer. The rounding unit lands on the same payer (lowest id) every time, so payers' totals drift from what they paid. Example: an expense of 2 paid by Ania 1 and Bartek 1, split equally between Kasia and Tomek. The balances are Ania +1, Bartek +1. The suggested transfers are Kasia → Ania 1 and Tomek → Ania 1, so Bartek is never paid back and Ania ends at +1. This happens only with simplify debts off and 2 or more payers or recipients. The error is a few minor units per entry, and it accumulates.
2. **`pairwise` › computes a settle-up…** fails (#231). Take an entry whose amount converts to 0 in the base currency, for example 1 EUR cent at rate `0.0001`, or 10 IDR in a PLN group. All payer weights become 0, `allocate` throws `RangeError: Sum of weights must be positive`, and every `settleUp` caller for that group throws.

Once a finding is fixed, its property passes, and this section must lose that item.

## Reading a failure

A failing property prints `Caused by:` followed by the case: the entries, the balances, the suggested transfers, and what is still unsettled. Amounts are in minor units, and members are named Ania, Bartek, Kasia, Tomek, Zosia (ids 1–5). Check it against the code by hand in a scratch `*.test.ts` under `packages/shared/src`, using `expense`, `income` and `settlement` from `src/test-fixtures.ts`. Delete the scratch file afterwards.

- **Real bug:** the case passes `Entry.safeParse`, a user could enter it, and the code breaks the property. Report it with the story. Do not change the property or the generators to make it pass, and do not fix product code unless asked.
- **Modeling error:** the generator produced something the app rejects elsewhere, or the property is stronger than the product promises. Typical causes are a new schema rule that `Entry.safeParse` doesn't express, such as `validateEntryInGroup` or currency limits, or an ADR that changes what settle-up promises. Fix `entry-arbitraries.ts` or the property, and cite the rule or ADR in your report.

## When a change is intended

- **New split mode or entry field:** extend `splitFor` / `expenseOrIncome` in `entry-arbitraries.ts` so the new shape is generated. Extend `describeSplit` in `story.ts` too.
- **Changed rounding (ADR-0016):** the properties stay the same. Only the expected failures may change.
- **New promise** (for example, pairwise transfers only between members who share an entry): add a property, then break the code on purpose and confirm the property fails before you trust it.

Then rerun, update the table and *Expected state*, and move the sync commit.
