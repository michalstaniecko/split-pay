# Paid back as a linked settlement, not a flag

A participant paying back their share of an expense ("Tomek paid me back for the pizza") is recorded as an ordinary **settlement** with an optional reference to **one** expense, and the expense's paid-back status is derived from those settlements instead of being stored on the expense. Balances, settle-up and stats ignore the reference, so the money math stays exactly as it is. The status can never contradict the balances, and the data model grows by a single optional field.

## Considered Options

- **A "paid back" flag per participant on the expense**: rejected. It doesn't move balances, so the flag and the balance disagree unless the user also records a separate settlement.
- **One settlement linked to several expenses, with an amount per expense**: rejected. It needs a list of allocations on the settlement for a case that two settlements, or one unlinked settlement, already cover.
- **Counting only settlements to the expense's current payers**: rejected. Fixing the payer afterwards would reset a participant who has already paid. Any linked settlement from the participant counts, whoever received it.

## Consequences

- The status follows later edits of the expense (partly paid back, or a note about overpayment) without warnings or migrations.
- Deleting an expense keeps its linked settlements as plain settlements, which preserves balances. Restoring the expense restores the link, because the reference is never cleared.
- Linking happens in the existing settle sheet ("Za co?", optional) and can be added, changed or removed when the settlement is edited. There is no separate repayment flow.
- Older clients must tolerate the new optional field in sync (ADR-0005).
