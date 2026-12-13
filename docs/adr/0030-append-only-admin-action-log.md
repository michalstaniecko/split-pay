# Append-only admin action log

Every mutating `/admin/*` request writes one row to `admin_actions(adminEmail, action, targetId, details, createdAt)` **in the same transaction** as the action itself (#166). There is no action without its record and no record without its action. `action` is one of `photo.delete`, `report.dismiss`, `user.block`, `user.unblock`, `entitlement.grant` and `entitlement.revoke`. `targetId` is the photo, report or user acted on, and `details` (JSON) holds what the action changed: the reason of a block, the block an unblock removed (who blocked, why, when), the grant a revoke removed, the reports a photo removal closed. Refused requests (400, 404) and reads write nothing; a successful no-op (unblocking an account that is not blocked) is still recorded.

The log is append-only: the API has no path that updates or deletes it. Admins read it in the admin panel (#185): `GET /admin/actions` (behind `requireAdmin`, read-only) returns entries newest first, paged by a cursor, filterable by `targetId`, `action` and `adminEmail`; the panel lists them with readable action labels and details, loads older entries on demand, and shows one blocked account's entries. It has no foreign keys, so a record outlives the photo, report or account it is about. It is the history that mutable rows lose: `account_blocks` keeps only the current block, `photo_reports` only the last resolution, `user_entitlements` only the current grant.

## Considered Options

- **Soft-deleting blocks and grants** (an `unblockedAt` column and so on): rejected. Each table would grow its own history columns, and photo deletions and dismissals would still have no record.
- **Logging to stdout or Sentry**: rejected. Not transactional with the change, and retention is outside our control.
- **A database trigger forbidding UPDATE and DELETE**: not now. Only the API writes to the database; a trigger can be added if other writers appear.

## Consequences

- A new mutating `/admin/*` route must call `recordAdminAction` inside its transaction, with a new `action` value.
- The log keeps admin emails and the emails of blocked users and ad-free grants after account deletion ([ADR-0010](./0010-account-deletion-turns-into-member-without-account.md)), as a record of moderation decisions. The privacy policy should say so.
- Removing a photo now deletes its bucket object inside the transaction; if the transaction then fails, the row stays without its object, as a failure after the bucket delete did before.
