# Append-only admin action log

Every mutating `/admin/*` request writes one row to `admin_actions(adminEmail, action, targetId, details, createdAt)` **in the same transaction** as the action itself (#166). There is no action without its record and no record without its action. `action` is one of `photo.delete`, `report.dismiss`, `user.block`, `user.unblock`, `entitlement.grant`, `entitlement.revoke`, `entry.redact`, `member.redact`, `group.redact` (#220), `notice.create`, `notice.update` and `notice.end` (#240). `targetId` is the photo, report, user, entry, member, group or notice acted on, and `details` (JSON) holds what the action changed: the reason of a block, the block an unblock removed (who blocked, why, when), the grant a revoke removed, the reports a photo removal closed. Refused requests (400, 404) and reads write nothing; a successful no-op (unblocking an account that is not blocked) is still recorded.

The log is append-only: the API has no request path that updates or deletes it. The only deletion is retention (#180): a daily job (`startAdminActionRetentionJob`, sharing `startDailyJob` with photo retention) deletes entries older than **12 months**. Admins read it in the admin panel (#185): `GET /admin/actions` (behind `requireAdmin`, read-only) returns entries newest first, paged by a cursor, filterable by `targetId`, `action` and `adminEmail`; the panel lists them with readable action labels and details, loads older entries on demand, and shows one blocked account's entries. It has no foreign keys, so a record outlives the photo, report or account it is about. It is the history that mutable rows lose: `account_blocks` keeps only the current block, `content_reports` ([ADR-0032](./0032-member-removal-is-not-a-ban-one-content-reports-table.md)) only the last resolution, `user_entitlements` only the current grant.

## Retention (#180)

Entries are kept for 12 months from when they were written, then deleted by the daily job, whatever they are about. The legal basis is our legitimate interest (GDPR Art. 6(1)(f)) in the security of the service and the accountability of moderation: a year covers appeals against moderation decisions (6 months under the terms) and questions about who did what. Account deletion does nothing extra: the entries naming the account (its id, and its email in block, unblock and ad-free details) or the admin simply expire. Entries are deleted, not anonymized: an entry without its target or admin is not a useful record.

## Considered Options

- **Soft-deleting blocks and grants** (an `unblockedAt` column and so on): rejected. Each table would grow its own history columns, and photo deletions and dismissals would still have no record.
- **Logging to stdout or Sentry**: rejected. Not transactional with the change, and retention is outside our control.
- **A database trigger forbidding UPDATE and DELETE**: not now. Only the API writes to the database; a trigger can be added if other writers appear (it would have to let the retention job delete old entries).
- **Keeping the log forever, or anonymizing old entries**: rejected (#180). Storage limitation (GDPR Art. 5(1)(e)) calls for a limit, and an anonymized entry no longer shows who decided what about whom.

## Consequences

- A new mutating `/admin/*` route must call `recordAdminAction` inside its transaction, with a new `action` value.
- The log keeps admin emails and the emails of blocked users and ad-free grants after account deletion ([ADR-0010](./0010-account-deletion-turns-into-member-without-account.md)), as a record of moderation decisions, for up to 12 months. The privacy policy and terms say so.
- Removing a photo now deletes its bucket object inside the transaction; if the transaction then fails, the row stays without its object, as a failure after the bucket delete did before.
