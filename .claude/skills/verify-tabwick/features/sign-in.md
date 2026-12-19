# Sign in

A user signs in with an email one-time code, with no password. After a correct code they land on the inbox, with no onboarding screens in between.

## Sub-features

- `signin-send` sends a code to an email address.
- `signin-code` signs in with the 6-digit code. The form submits on its own once 6 digits are typed.
- `signin-errors`: a malformed email shows `Enter a valid email address.`; a wrong code shows `Invalid or expired code.`
- `signin-guest`: `Continue without an account` opens the inbox with local-only groups.

## How to get to it (user POV)

- A fresh install opens on the sign-in screen.
- When signed out, tap the inbox banner `Sign in to invite friends`.
- Opening a group link while signed out goes to sign-in with `Sign in to join the group.`

## Driving it with Maestro

Preconditions:

- `verify-tabwick doctor` is all `ok`. The flow reinstalls the app, so it is signed out.

Steps:

- **Open sign-in.** The app launches. `extendedWaitUntil` one of `Email address`, `Sign in to invite friends` or `Profile`.
- **Send code.** `tapOn: "Email address"`, `inputText: ${EMAIL}`, then `tapOn: "Send code"`. The field `One-time code` appears with the hint `Enter the code sent to verify@example.com.`
- **Enter code.** `tapOn: "One-time code"`, then `inputText: ${OTP}`. The inbox opens and the header shows the `Profile` button.
- **Proof.** Take the `signed-in-inbox` screenshot. Then check the session row:

  ```sh
  psql … -c "select u.email from session s join \"user\" u on u.id=s.user_id"
  ```

  It lists `verify@example.com`.

## Gotchas

- In English the screen title and the submit button both read `Sign in`. Match `Send code` / `One-time code` instead.
- Codes for any email other than the review account are only in `$TMPDIR/tabwick-verify/api.log`, because no mail service runs. Use `verify-tabwick otp <email>`.
- The API caps code sends per email (`sign_in_code_sends`). Many runs in a row with one non-review email can hit the cap. Use `up --fresh` or another address.
- The simulator keychain survives an uninstall. `verify-tabwick reset` clears it; skipping that leaves you signed in to a session that may be gone.
