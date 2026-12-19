# Removing a member's account is not a ban; one content_reports table; admin redaction scrubs history

App Store guideline 1.2 asks apps with user-generated content for an in-app way to report objectionable content and to cut off abusive users (#220). Before #220 only photos could be reported in the app; a name, an entry or a group could be reported only by email, and a user could cut someone off only by leaving the group.

**Reporting.** A signed-in member can report a photo (as before), an **entry** (expense, income, settlement: its title), a **member** (its name) or a **group** (its name and emoji), with a reason and optional details, as photo reports work. All kinds live in one `content_reports` table, which replaces `photo_reports`: a `targetKind`, the target's id and group, the reporter, the **reported user** (the entry author's account, the member's account, the group owner's account; none when that member has no account) and a **snapshot** of the reported text taken when the report is made, so the admin sees what was reported even after it is edited, redacted or deleted. Reports reach the admin panel (app and web, [ADR-0028](./0028-admin-panel-on-the-web.md)); nobody is notified. Local groups ([ADR-0021](./0021-local-groups-without-an-account.md)) never reach the server and have no reporting.

**Admin actions.** Each report can be dismissed, or its reported user blocked ([ADR-0029](./0029-blocks-keyed-by-email.md)). Besides deleting a photo, an admin can **redact** the reported text: an entry's title becomes "—"; a member's name is cleared to the "Deleted user" marker ([ADR-0019](./0019-account-deletion-keeps-name-by-default.md)); a group's name becomes "—" and its emoji is reset. A redaction also scrubs the old text from the group's change history, so no member can bring it back with undo. It is logged in the admin action log ([ADR-0030](./0030-append-only-admin-action-log.md)) like every admin action, and cannot be undone.

**Removing from a group.** Any member can remove another member's account from a group ("Usuń z grupy"), except the owner's member. As with leaving, the member stays as a member without an account with the same name, so entries and balances are intact; unlike leaving, a non-zero balance does not block it. The removal is recorded in the change history; the removed user loses access to the group and its notifications. It is **not a ban**: the removed user can rejoin or claim the member again through the group link, unless a member revokes the link. The ban is the admin block.

## Considered Options

- **Only the owner may remove members**: rejected. It is a role in disguise ([ADR-0008](./0008-no-roles-full-change-history.md)); an abusive owner would be beyond reach, and an absent owner would leave the group stuck.
- **Removal bans the user from the group** (a per-group deny list checked on join and claim): rejected. It adds a second, group-level block next to the admin block, needs its own undo and appeal story, and a removed friend who was removed by mistake could not come back. Revoking the group link already shuts the door.
- **Removing the member entirely**: rejected. Entries and balances refer to the member; deleting it would break the other members' balances. Removal keeps the member, as leaving and account deletion do ([ADR-0010](./0010-account-deletion-turns-into-member-without-account.md)).
- **A table per report kind** (`photo_reports`, `entry_reports`, …): rejected. Same columns, same resolution and same admin list four times over; one table with a `targetKind` keeps one queue and one resolution path.
- **Redaction as an ordinary edit** (kept in the change history, undoable by members): rejected. Any member could restore the reported text with one tap, and the text would stay readable in the history.
- **Admin deletes the entry or group instead of redacting**: rejected. Deleting an entry changes balances, and deleting a group takes everyone's data with it; redaction removes only the offending text.

## Consequences

- `photo_reports` rows move to `content_reports` with `targetKind = photo`; the admin panel lists all kinds in one queue.
- A report keeps the snapshot of the reported text as the record of the moderation decision, also after the text is redacted or the account is deleted (the links to deleted accounts are removed, as before).
- A report on a member without an account, or on a group whose owner's member has no account, has no reported user to block; the admin can still redact.
- The change history is no longer fully undoable: a redaction leaves "—" or "Deleted user" where the old text was, with no way back. Members can still rename a member without an account or retitle an entry afterwards.
- Removing a member is a group action available to everyone, so a group can split into factions removing each other; the history shows who did it, and an admin block remains the answer to abuse.
- Redactions add the `entry.redact`, `member.redact` and `group.redact` actions to the admin action log (ADR-0030).
