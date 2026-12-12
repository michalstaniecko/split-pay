# Blocks keyed by email, outliving account deletion

A block is on the account's **normalized email** (trimmed, lowercased), not on the `user` row: `account_blocks(email, reason, blockedBy, blockedAt)` with the email as its primary key and no foreign key to `user`. Before #160 the row referenced `user.id` with `ON DELETE CASCADE`, so a blocked user could delete their account (which [ADR-0019](./0019-account-deletion-keeps-name-by-default.md) lets them do) and sign in again with the same email to a fresh, unblocked account.

Now `requireUser` and the Better Auth `before` hook check the session user's email against the block list. Signing in is still allowed (ADR-0019), so a new account created for a blocked email starts blocked without a separate check at user creation. Blocking an admin is refused (`cannot_block_admin`, #165), so the list never cuts off an `ADMIN_EMAILS` address.

The admin panel keeps working by user id: blocking looks up the user's email, unblocking removes the block on the user's current email, and the list of blocked accounts joins `user` on the normalized email. A block whose email has no account (deleted) is not listed; it reappears once someone signs in with that email, and the admin can unblock it then.

## Considered Options

- **A second `blocked_emails` table next to `account_blocks`**: rejected. Two tables to keep in sync for one fact, and the user-keyed row would still vanish with the account.
- **Refusing sign-in for a blocked email**: rejected. A blocked user must still reach account deletion (ADR-0019, GDPR erasure, Apple's in-app deletion rule).
- **Hashing the email**: rejected for now. The block must be shown to admins with its email, and the reason and admin already sit next to it.

## Consequences

- Account deletion removes every personal record except a block: a blocked user's email (with the reason and the admin) stays until an admin unblocks it. This is the legitimate interest of keeping a rule-breaker out; the privacy policy should say so.
- An email change is not a way out: a blocked session cannot reach Better Auth's account endpoints.
- `account_blocks` rows from before the migration got their account's email; blocks of already deleted accounts had been cascaded away and are not restored.
