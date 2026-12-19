# Tabwick verification map

This folder is the maintained source of user journeys for the Tabwick mobile app (iOS simulator, Maestro). Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Start the stack with `verify-tabwick up` and confirm `verify-tabwick doctor` prints only `ok` lines.
  - API: `http://localhost:3201`, database `splitpay_verify`.
  - Metro: `:8091`.
  - Simulator: `Tabwick Verify`, English locale.
- `verify-tabwick flow` reinstalls the app before every run, so every flow starts signed out and with no local data. Pass `--keep` to continue from the current app state.
- Signed-in flows use the review account `verify@example.com` with the fixed code `424242`. A second user is any other email; read its code with `verify-tabwick otp <email>`.
- The server data persists across flows until `verify-tabwick up --fresh`. Flows must not depend on an empty inbox: match by the names they create.
- Never drive a simulator or server this helper did not start.

## Driving conventions

- Match accessibility labels and visible English text (`apps/mobile/src/locales/en/messages.po`). The app has no `testID`s apart from ad banners.
- Run `hideKeyboard` after every `inputText`. The keyboard covers the lower half of forms, and taps on hidden buttons type letters instead.
- Use `scrollUntilVisible` before tapping anything near the bottom of a form or sheet.
- Match amounts with a regex. In English they render as `€42.50`; in Polish as `42,50 €`.
- Inspect live labels with `maestro --device <udid> hierarchy`.

## Proof and skip reporting

- Keep the flow's `takeScreenshot` before and after the step that matters, plus `final.png`.
- Mutation proof needs two more checks:
  - a second view: relaunch the app and find the data again;
  - the stored row:

    ```sh
    docker exec split-pay-postgres-1 psql -U splitpay -d splitpay_verify -c "<query>"
    ```

    Save its output into the run folder.
- Amounts are stored as integers in minor units (ADR-0003): `42.50` EUR is `4250`.
- Report an unreachable path with the attempted step and the unmet precondition. Never report a journey verified through a different entry point than the one named.

## Features

| Feature | Flow | Status |
|---|---|---|
| [Sign in](./sign-in.md) | `flows/sign-in.yaml` | proven 2026-12-19 |
| [Create a group](./create-group.md) | `flows/create-group.yaml` | proven 2026-12-19 |
| [Add an expense](./add-expense.md) | `flows/add-expense.yaml` | proven 2026-12-19 |
| [Balances and settling up](./balances-settle.md) | none yet | recipe only |
| [Share a group link and join](./group-link.md) | none yet | recipe only |
