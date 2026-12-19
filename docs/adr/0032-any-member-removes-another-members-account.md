# Any member removes another member's account from a group

App Store Guideline 1.2 asks an app with user-generated content to let people deal with an abusive user, not only report them (#220). In a group that user is a member with an account. Any member can now remove that account from the group with **"Usuń z grupy"** in the member sheet (tap the member in Group info), behind a destructive confirmation. `DELETE /groups/:groupId/members/:memberId/account` sets the member's account to null, as leaving does. The member stays as a member without an account under the same name. Entries reference members, not users ([ADR-0007](./0007-members-without-account-and-claiming.md)), so every entry and balance stays as it was, the same way account deletion keeps the member ([ADR-0010](./0010-account-deletion-turns-into-member-without-account.md)).

- **Any member may remove another member's account.** There are no roles ([ADR-0008](./0008-no-roles-full-change-history.md)). The change history records `member.remove` with the remover as the actor, so everyone sees who removed whom. It cannot be undone from the history; the way back is the group link.
- **Removal is not a ban.** The removed user can rejoin through the group link, and claim their member again, unless a member revokes the link. Revoking the link is how a group keeps someone out. The app-wide ban is the admin block ([ADR-0029](./0029-blocks-keyed-by-email.md)).
- **A non-zero balance does not stop it.** Leaving needs a zero balance, but removal keeps the member row and only drops the account link, so the debt stays with the member and the other members' balances stay correct.

Removing yourself is leaving ("Opuść grupę"), which keeps its zero-balance rule; the API answers `400 cannot_remove_self`. Removal also works in an archived group. Local groups have no accounts, so they do not offer it.

## Considered Options

- **Owner-only removal**: rejected. It is the first group role, which ADR-0008 rejects, and the owner may be the abusive user or may have left.
- **A ban list per group**: rejected. It would be a second block next to the admin block, with its own list to manage. Revoking the group link already keeps the removed user out.
- **Deleting the member**: rejected. Entries reference the member (ADR-0007, ADR-0010); deleting it would change other people's entries and balances.

## Consequences

- The removed user's queued pushes about the group are replaced by one silent sync push, so their devices drop the group at once.
- "Every change can be undone" (ADR-0008) has an exception: `member.remove` is recorded but not undoable.
- The removed member looks like any member without an account, and any member can rename it.
