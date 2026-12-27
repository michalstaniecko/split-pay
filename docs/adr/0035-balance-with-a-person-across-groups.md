# Balance with a person across groups: private pins, computed from each group's settle-up

The same person often appears in several groups. Users want one answer to "how much do we owe each other?". A user can **pin a person** and see the **balance with a person** (GLOSSARY) across the active groups they share.

- **A person is a user, matched by account.** Names repeat and members without an account can't be matched between groups, so only users can be pinned. The API returns user ids and names, never emails.
- **Pinning is private and one-sided** (`pinned_people`). It reveals nothing new: a balance is made only of groups both people already see. So there is no request to accept, and nobody is notified. A pin outlives the last shared group, but the person is listed only while an active group is shared.
- **The balance is the sum of the settle-up transfers between the two members**, group by group, computed by the ledger in `packages/shared`. It respects each group's debt simplification, so it always equals the group's balance drawer. A group can therefore show nothing between two people who paid for each other, when simplification routes the debt through someone else.
- **A group whose settle-up can't be computed** (the ledger throws on an inconsistent entry) comes back with `amount: null`. It stays out of the balance, is shown as not counted and never as settled, and does not block the other groups.
- **Currencies are never summed.** One balance per base currency; a converted total would change daily and match no real transfer.
- **One transfer is recorded as an ordinary settlement in every group.** `POST /people/:userId/settlements` writes them in one transaction. It takes the amounts the user saw and answers 409 `balance_changed` when they are out of date. Entry ids come from the client, so a retry is safe.
- **"Osoby" is its own screen behind an icon in the inbox header.** Groups are the core of the app, so people take no space in the group list. The cost: balances with people are not visible on the home screen.
- **It needs a connection.** The balance spans groups edited by others, and a queued settlement of stale amounts would be wrong in several groups at once. The rest of the inbox works offline as before.
- **A nudge is one push** with the net amount, recorded as a nudge in each group the person owes in, so the per-group 24 h limit still holds.

Everything is additive ([ADR-0033](./0033-older-app-versions-version-headers-minimum-version-in-app-notices.md)): new routes under `/people` and one new table. An app that does not know people sees normal settlements and normal deletions.

## Considered Options

- **A friends list with invitations**: rejected. It adds accepting, refusing and blocking for data both sides already have, and the word "friend" (PL: znajomy) promises a social feature.
- **People in the inbox itself**: rejected after trying a section above the groups. It pushed the groups down for a secondary feature. Below the groups it is out of sight with many groups, mixed into the list it blurs what a row is, and a Grupy / Osoby switch gives both the same weight.
- **Pairwise "who paid for whom" amounts instead of the settle-up**: rejected. The total would disagree with the groups' drawers, and paying it would leave balances open in groups that simplify debts.
- **A cross-group settlement as a new entry kind**: rejected. Installed apps would show it as an unsupported entry, and it would belong to no single group's history.
- **Computing it on the device from the SQLite copy**: rejected for now. The copy holds what the device last synced for each group, and settling needs current amounts from the API anyway.

## Consequences

- `GET /people` reads all entries of the user's active groups on each call. Cache or precompute balances when that gets slow.
- "Cofnij" deletes the settlements one by one. If a request fails, some groups stay settled and the app says so; retrying is safe.
- Groups with the same pair of people but different base currencies need one transfer per currency.
