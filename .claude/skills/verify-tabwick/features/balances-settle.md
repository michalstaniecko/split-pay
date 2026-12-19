# Balances and settling up

The balances sheet shows each member's net balance and the suggested transfers (`Who pays whom`). A settlement records a repayment, which shows in the Conversation as a system message and zeroes the balance.

## Sub-features

- `balances-view` shows member rows and the `Who pays whom` transfers.
- `settle-payback`: `Pay back` on my own debt opens the settle sheet with the amount prefilled.
- `settle-other`: `Other settlement` picks `Who pays back` and `To whom` freely.
- `settled-state` shows `Everyone is settled up.`

## How to get to it (user POV)

- Conversation → the balance banner (`You are owed …` / `You owe …`) or `Balances ›`.

## Driving it with Maestro

Preconditions:

- `add-expense.yaml` has run: Sam owes me €21.25.

Steps:

- **Open balances.** `tapOn: "Balances ›"`. The `Balances` sheet lists Sam with an amount to pay, and the transfer `Sam → You: €21.25`.
- **Record a settlement.** `tapOn: "Other settlement"`. Pick `Sam` under `Who pays back`, check `To whom` is me, then `tapOn: "Save settlement"`. The Conversation shows `Settlement: Sam → … · €21.25`.
- **Settled.** Open `Balances ›` again. It shows `Everyone is settled up.`
- **Proof.** Take screenshots of both balances states. Then query:

  ```sh
  psql … -c "select kind, amount from entries where kind <> 'expense'"
  ```

  It shows one settlement row of `2125`.

## Gotchas

- The banner's accessibility label spells the currency out. Match its visible text or `Balances ›`.
- `Pay back` appears only on debts the signed-in user owes. Here the user is owed, so use `Other settlement`, or add an expense that Sam paid.
- Not proven yet. Write `flows/settle.yaml` and run it once before relying on these labels.
