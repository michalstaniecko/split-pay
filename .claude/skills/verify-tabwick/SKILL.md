---
name: verify-tabwick
description: Drive the Tabwick (split-pay) mobile app on an iOS simulator the way a user does, against a disposable local API and database, and capture proof. Use to prove a change to apps/mobile, apps/api or packages/shared works end to end (sign in, groups, expenses, balances, settling, group links), or when asked to verify, smoke-test or demo the app.
---

# Verify Tabwick

Tabwick's main surface is the native mobile app. This skill runs it as a Debug build on a dedicated iOS simulator, **Tabwick Verify**. The app talks to its own API on `:3201` with its own database, `splitpay_verify`, and loads its JavaScript from its own Metro on `:8091`. Maestro drives it by visible text and accessibility labels.

Everything goes through one helper. Run it from the repo root:

```sh
B=.claude/skills/verify-tabwick/bin/verify-tabwick
```

| Command | What it does |
|---|---|
| `$B up [--fresh]` | Starts the stack: Postgres (the shared `split-pay-postgres-1` container), the API, Metro and the simulator. `--fresh` drops and recreates `splitpay_verify` first. |
| `$B build` | Builds the native Debug app, installs it on the simulator and saves a copy in the state folder for resets. Needs a running stack (`up` first). |
| `$B reset` | Reinstalls the app, resets the simulator keychain and points the app at Metro. The result is signed out with no local data. |
| `$B doctor` | Read-only check of the whole stack. Exits 1 on any FAIL. |
| `$B flow [--keep] <file.yaml> [label]` | Resets the app (unless `--keep`), runs a Maestro flow and writes its evidence to a run folder. |
| `$B shot <name>` | Takes one simulator screenshot into the artifacts folder. |
| `$B otp <email>` | Prints the latest sign-in code the API logged for that email. |
| `$B down [--wipe]` | Stops the API and Metro. `--wipe` also drops the database and shuts the simulator down. |

Ports, the database and the simulator name can be overridden with `VERIFY_API_PORT`, `VERIFY_METRO_PORT`, `VERIFY_DB` and `VERIFY_SIM_NAME`.

## Launch

1. `$B up --fresh`. Ready means three lines:
   - `API up at http://localhost:3201`, after migrations ran and `/health` answered;
   - `Metro up at http://localhost:8091`;
   - `ready: simulator 'Tabwick Verify' …`.
2. If `up` printed `app not installed`, or the state folder has no `Tabwick.app` (for example after a reboot cleared `$TMPDIR`), run `$B build`.
   - The first build takes about 10 minutes. It runs `expo prebuild` into the gitignored `apps/mobile/ios/`, and its log is `$TMPDIR/tabwick-verify/build.log`.
   - Rebuild only after native changes: `app.json`, `app.config.ts`, a new native package, or an Expo SDK bump. Metro serves JS and TS changes live.
3. `$B doctor` must print only `ok` lines.

The Debug build finds Metro through the app's `RCT_jsLocation` default, which `reset` and `build` set to `localhost:8091`. If the app shows the red screen `No script URL provided`, the default is missing: run `$B reset`. Don't use Maestro's `clearState`, because it wipes that default.

The app starts with no data. Flows sign in as the store review account, `verify@example.com` with the fixed code `424242`, so no email is sent. Any other email gets a code in the API log, which `$B otp <email>` reads. That is how you sign in a second user.

To work in parallel with another checkout, export different `VERIFY_*` values. `up` refuses a port it did not open. Never drive the simulators named `iPhone 18 Pro` / `iPhone 18 Pro Max`: they belong to the user and the screenshot tooling.

## Doctor

Run `$B doctor` before driving and whenever something looks off: a blank screen, the wrong data, or a network error in the app. It checks:

- the API and Metro were started by this helper (pid files in `$TMPDIR/tabwick-verify/`);
- `/health` answers;
- the API is connected to `splitpay_verify`;
- Metro reports `running`, was started with `EXPO_PUBLIC_API_URL=http://localhost:3201`, and serves this checkout's `apps/mobile`;
- the app points at Metro `:8091`;
- the simulator is booted and has `app.tabwick` installed;
- `maestro` is on `PATH`.

Logs live in `$TMPDIR/tabwick-verify/{api,metro,build}.log`. A red error screen in the app is a Metro bundling error: read `metro.log`.

## Drive

Maestro flows live in `flows/`: `sign-in.yaml` → `create-group.yaml` → `add-expense.yaml`, each building on the previous one through `runFlow`. `flow` resets the app first, so each run starts signed out. The server data stays until `up --fresh`, so match by names a flow creates, not by an empty inbox.

```sh
$B flow .claude/skills/verify-tabwick/flows/add-expense.yaml
```

`flow` passes `EMAIL`, `OTP` and `API` to Maestro as `${…}` variables.

- **Selectors.** The app has almost no `testID`s. Match accessibility labels and visible text instead. The simulator is set to English, so use the EN strings from `apps/mobile/src/locales/en/messages.po`.
- **Ambiguous text.** In English the sign-in title and button both read `Sign in`.
- **Amounts.** They are formatted per locale, so match them with a regex (`".*42.50.*"`).
- **Taps.** Prefer `tapOn: "<label>"` to coordinates.
- **Keyboard.** After every `inputText`, run `hideKeyboard`. Then `scrollUntilVisible` before tapping anything low on a form. Otherwise the tap lands on the keyboard and types a letter.
- **Building a new journey.** Copy the nearest flow, then run `maestro --device <udid> hierarchy` to read the live labels.

To explore by hand, use `maestro --device $(xcrun simctl list devices | awk -F'[()]' '/Tabwick Verify/{print $2}') studio`, or open deep links with `xcrun simctl openurl <udid> tabwick://groups/<id>`.

The feature map in [`features/README.md`](features/README.md) is the source of journeys. Read the matching feature file before you verify a change.

## Evidence

Each `flow` run writes to `~/.cache/tabwick-verify/artifacts/<timestamp>-<label>/`:

- `maestro.log`: the command-by-command transcript;
- `exit-code`;
- `maestro/`: the Maestro report, the `takeScreenshot` PNGs and, on failure, the view hierarchy;
- `final.png`: the end state.

The folder is outside the repo and survives `down --wipe`.

Proof standards:

- **Drive the real user path.** Use the UI, not API calls or deep links into a state the user could not reach. A deep link is a valid entry point only where the user gets one, such as a shared group link.
- **Capture the action and the result.** Take a screenshot before and after the step that matters, not only the final screen.
- **Check side effects from a second view.** Relaunch the app and find the data again (the flows do this). Also read the row the action wrote:

  ```sh
  docker exec split-pay-postgres-1 psql -U splitpay -d splitpay_verify -c '\dt'
  ```

  Then query the relevant table and save the output into the run folder.
- **Mocks.** Push, email and photos are off on this stack: there is no push service, OTP codes go to the log, and S3 is not set, so photo routes answer 503. For a change that touches photos, run `pnpm s3:up`, then `VERIFY_S3=1 $B up`: the API then uses the local store from `compose.yaml`. Say which boundary was not exercised.
- **Report a FAIL as a FAIL.** Include the exit code, the failing step and its screenshot. Never loosen a flow to make it pass.

## Cleanup

- `$B down` stops only the API and Metro this helper started. It kills their process groups from the pid files, never by process name.
- `$B down --wipe` also drops `splitpay_verify` and shuts down the `Tabwick Verify` simulator. The simulator stays installed, so the next run skips the build.
- Artifacts in `~/.cache/tabwick-verify/artifacts/` are never deleted.
- The shared Postgres container is left running: other worktrees use it.

## Not covered here

- **Android.** Use the emulator with `EXPO_PUBLIC_API_URL=http://10.0.2.2:3201`; this is not wired into the helper yet.
- **The web app** (group preview `/g/<token>` and admin panel `/admin`). Metro serves it at `http://localhost:8091`, but no browser harness is set up.
- **Release builds and store screenshots.** See `store/README.md`.
