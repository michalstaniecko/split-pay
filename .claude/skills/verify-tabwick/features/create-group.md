# Create a group

A signed-in user creates a synced group with a name, emoji, colour and base currency, then adds people: by invite link, or by name without an account.

## Sub-features

- `group-create` creates a group with a name and base currency.
- `group-trip-dates` sets trip dates through the `Trip with dates` switch.
- `group-add-person` adds a person without an account on the `Add people to “<name>”` sheet.
- `group-later` skips adding people with `I'll do it later`.
- `group-local`: when signed out, creates a local group with `Your name` and `Person 1…` fields (`Data is only on this phone`).

## How to get to it (user POV)

- Inbox → floating `New` → `New group`.

## Driving it with Maestro

Preconditions:

- Signed in through `runFlow: sign-in.yaml`.

Steps:

- **Open the form.** `tapOn: "New"`, then `tapOn: "New group.*"`. The `New group` modal shows a name field with the placeholder `e.g. Lake trip 2026`.
- **Fill it in.** Tap the placeholder, `inputText: "Verify trip"`, `hideKeyboard`, scroll to `EUR` and tap it, then scroll to `Create group`.
- **Create.** `tapOn: "Create group"`. The Conversation opens with the sheet `Add people to “Verify trip”`.
- **Add a person.** `tapOn: {text: "Name", index: 0}`, `inputText: "Sam"`, `hideKeyboard`, `tapOn: "Add"`. `Sam` shows under `Added people`.
- **Finish.** `tapOn: "Done"`. The Conversation shows `Add the first expense`.
- **Proof.** Take the `new-group-filled` and `conversation-empty` screenshots. Then query:

  ```sh
  psql … -c "select g.name, g.base_currency, m.name from groups g join members m on m.group_id=g.id"
  ```

  It shows `Verify trip | EUR` with two members.

## Gotchas

- The name input has no accessibility label. Tap its placeholder.
- Without `hideKeyboard`, `tapOn: "EUR"` hits the keyboard and types a letter into the name. A failure screenshot of `Verify tripv` means this happened.
- Signed out, the form is different: there are no trip dates, and it has fields for people.
