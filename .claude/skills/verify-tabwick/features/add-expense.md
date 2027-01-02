# Add an expense

A group member records an expense. The quick composer at the bottom of the Conversation adds one paid by me, split equally, dated today. The full form (`+`) sets the payer, the split mode, the category and the date. The new bubble shows the amount and `your share`, and the balance banner updates.

## Sub-features

- `expense-composer` adds an expense from the composer: amount, title, Send.
- `expense-form` uses the full form: the rows `Paid by`, `Split` (`Equally`, `Exact amounts`, `Shares`, `Common + personal`), `Category`, `Date` and `Receipt` each open a panel, closed with `Close` or `Done`. `Save` is at the top.
- `expense-income` records `↓ Income` instead of `Expense` in the full form.
- `expense-edit-delete`: a long press on a bubble shows Edit, Delete, History and Copy amount. Delete shows an undo snackbar, with no confirmation.

## How to get to it (user POV)

- Inbox → group row → the composer fields `Amount` / `Title` and the `Send` button.
- Inbox → group row → `+`, labelled `Full expense form`.

## Driving it with Maestro

Preconditions:

- A group `Verify trip` in EUR with `Sam`. `create-group.yaml` sets this up.

Steps:

- **Type the expense.** `tapOn: "Amount"`, `inputText: "42.50"`, `tapOn: "Title"`, `inputText: "Pizza"`.
- **Send.** `tapOn: "Send"`. A bubble with `Pizza`, `€42.50` and `your share €21.25` appears. The banner reads `You are owed €21.25`.
- **Second view.** Run `stopApp`, then `launchApp`, tap `Verify trip.*`, and wait for `.*Pizza.*`.
- **Proof.** Take the `expense-sent` and `expense-after-relaunch` screenshots. Then query:

  ```sh
  psql … -c "select title, amount, currency from entries"
  ```

  It shows `Pizza | 4250 | EUR`.

## Gotchas

- The bubble's accessibility label is one merged sentence (`Expense €42.50: Pizza. Paid by …`). Match it with `.*Pizza.*`.
- Run `hideKeyboard` before the `Send` button only if the keyboard covers it. On the 6.3" simulator it stays visible.
- Known bug (2026-12-19): while the Conversation is shorter than the screen, its day header shows twice. One copy is pinned at the top and the real one sits above the bubbles. This is FlashList 2.3.2, unfixed in 2.3.3: with `startRenderingFromBottom`, the sticky overlay ignores the bottom-alignment margin. Don't match day headers by count.
