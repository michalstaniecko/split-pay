# split-pay

Splitting shared expenses between friends — from a single bill to a multi-day trip — and working out who pays back whom and how much.

The app UI is Polish-first, so each term lists its Polish UI name.

## Groups and people

**Group** (PL: Grupa):
The only container for expenses and members; it can have an optional date range.
_Avoid_: Event, bill (as a container)

**Trip** (PL: Wyjazd):
A group with a date range. Not a separate entity — just the everyday name for a group with dates.
_Avoid_: Journey, excursion, event

**Quick bill** (PL: Szybki rachunek):
A group with a single expense, created from one sheet in a single step.
_Avoid_: Bill, shared bill

**Local group** (PL: Grupa lokalna):
A group that exists only on the device where it was created and is never shared with anyone. Everyone in it is typed in by hand; others learn what they owe only through a settle-up summary. Created without an account.
_Avoid_: Offline group, guest group, private group

**User** (PL: Użytkownik):
A person with an account in the app.
_Avoid_: Account (meaning a person)

**Member** (PL: Członek):
A person belonging to a group — with or without an account. Expenses, shares and balances always refer to a member, never to a user.
_Avoid_: Participant, user (in a group context)

**Member without account** (PL: Członek bez konta):
A member who has no account or has not yet claimed their profile; others enter their expenses.
_Avoid_: Ghost, guest, placeholder, virtual person

**Device member** (PL: Ja):
The member of a local group who stands for the person holding the device — the "me" of a local group, since there is no user behind it.
_Avoid_: Guest, local user, owner

**Owner** (PL: phrased as „Grupę założono: {name}”):
The member who created the group; the only one who can permanently delete it. Ownership belongs to the member, not the user: claiming the owner's member makes you the owner. If the owner's member has no account, every member may delete the group.
_Avoid_: Admin, founder

**Deleted user** (PL: Usunięte konto):
The name shown, in the viewer's own language, for a member whose user deleted their account and chose to remove their name too. Not used for a redacted name (see Redaction). Stored as a marker, not text. By default a deleted account keeps its member's last name instead.
_Avoid_: Anonymous, unknown person (that is only a fallback for missing "added by" data)

**Former member** (PL: Osoby, które opuściły grupę):
A member who left the group. Their entries and balance stay in the group.
_Avoid_: Ex-member, removed member

**Remove from group** (PL: Usuń z grupy):
Any member cutting another member's account off a group (never the owner's member). The member stays as a member without an account with the same name, so entries and balances are intact; a non-zero balance does not stop it. Not a ban: the removed user can rejoin or claim the member through the group link until a member revokes it.
_Avoid_: Kick, ban, delete member

**Blocked user** (PL: Konto zablokowane):
A user an admin has cut off from all groups for breaking the rules. They can still sign in, but can only sign out or delete their account. The block is on their email, so deleting the account and signing in again does not lift it.
_Avoid_: Banned user, suspended account

**Person** (PL: Osoba, screen „Osoby”):
Another user, seen across all the active groups I share with them. Matched by account, never by name or email, so a member without an account is not a person in this sense.
_Avoid_: Friend, contact, znajomy

**Pinned person** (PL: Przypięta osoba; „Przypnij osobę”, „Odepnij”):
A person a user keeps on the „Osoby” screen to see the balance with them. Private and one-sided: nobody is asked, invited or told.
_Avoid_: Friend, follow, favourite, invitation

**Admin** (PL: Administrator):
An app-wide moderator: a user whose email is on the API's `ADMIN_EMAILS`. Not a group role. Reviews reports, redacts reported content, blocks and unblocks users, grants ad-free and premium access. Admins cannot be blocked.
_Avoid_: Moderator role, group admin, owner

**Admin panel** (PL: Panel administratora):
Where admins moderate: in the app from Profile, and in a browser at `/admin` — the only place with sign-in on the web.
_Avoid_: Dashboard, back office

**Receipt reading** (PL: Odczyt paragonu; „Odczytaj kwoty”):
A vision model proposing the receipt lines of a receipt photo. Always asked for by a user, always checked by a person, never saved by the API.
_Avoid_: OCR, scan, import

**Receipt check** (PL: Sprawdzanie zdjęć):
A vision model telling whether a receipt photo shows a receipt, for every receipt photo attached to an entry. It only files a report for an admin; it never hides or removes a photo.
_Avoid_: Moderation (that is what admins do), scan, verification (an upload is verified: size and type)

**Receipt line** (PL: Pozycja):
One purchased item on a receipt, with what is to pay for it after its discount, its name and its place on the photo.
_Avoid_: Row, product, entry (an entry is an expense, income or settlement)

**Unassigned part** (PL: Nieprzypisane):
The part of a receipt's total that no amount on the photo gives to a member. Split equally or covered by the payer.
_Avoid_: Rest, remainder, common part (the split mode's name for it once saved)

**Report** (PL: Zgłoszenie):
A signed-in member's complaint about a photo, an entry (title), a member (name) or a group (name, emoji), with a reason and a snapshot of the reported text, sent to the admin panel. The receipt check files one as well, without a reporter. The reported user is not told.
_Avoid_: Flag, complaint, ticket

**Feedback** (PL: Opinia):
What a signed-in user tells the admins about the app itself: a new option, a change or something that doesn't work. An admin sends it to GitHub Issues, without its author, or dismisses it.
_Avoid_: Report (about other people's content), ticket, review

**Redaction** (PL: Usunięcie treści):
An admin replacing reported text: an entry's title, a member's name and a group's name become "—", and the group's emoji is reset. The app says the text was removed after a report. It also scrubs the old text from the change history and cannot be undone.
_Avoid_: Censoring, editing (by an admin)

**Admin action log** (PL: Dziennik działań administratorów):
The append-only record of every change an admin made: who, what, to which photo, report or user, and when. Kept after the photo or account is gone, for 12 months.
_Avoid_: Audit trail, history (history is a group's change history)

**Claim** (PL: Przejęcie):
Linking a member without account to a user, transferring their whole history in the group to that user.
_Avoid_: Merge, link-up

**Attendance** (PL: Obecność):
One or more ranges of trip days on which a member is present (a member can leave and come back); it determines the default split participants. No attendance means present for the whole trip.
_Avoid_: Availability, stay

**Conversation** (PL: Rozmowa):
A group's entries shown as a thread of messages from their payers, ordered by entry date and separated by days.
_Avoid_: Chat, feed, timeline, expense list

**Group info** (PL: Informacje o grupie):
The screen with a group's members, group link, stats, change history and settings.
_Avoid_: Group settings, group details

**Group link** (PL: Link grupy):
A secret, revocable link that leads to joining the group (in the app) or to its group preview (on the web).
_Avoid_: Email invitation, group code

**Group preview** (PL: Podgląd grupy):
The read-only view of a group that a group link opens without the app: a formal statement of the settle-up, every member's balance and the list of entries. Anyone holding the link can read it without saying who they are.
_Avoid_: Web Conversation, web view

**Personal claim link** (PL: Osobisty link przejęcia):
A link pointing to a specific member without account to be claimed. Without the app it opens the same group preview as the group link, with that member highlighted.

## Money

**Entry** (PL: Wpis):
The common name for an expense, an income and a settlement — everything that changes balances in a group.
_Avoid_: Transaction, operation, record

**Unsupported entry** (PL: Nieobsługiwany wpis):
An entry this version of the app can't read, because a newer version added its kind or split mode. It keeps its place in lists as "Update the app to see this entry", can't be edited or deleted from this version, and never counts in balances computed on the device.
_Avoid_: Unknown entry, broken entry

**Unsupported change** (PL: Nieobsługiwana zmiana):
A change in Activity or the change history this version of the app can't read, because a newer version added its kind. It keeps its place as "Update the app to see this change" and can't be undone from this version.
_Avoid_: Unknown change

**Entry date** (PL: Data wpisu):
The calendar day an entry belongs to; it orders the Conversation and decides who is present for the default split. Any day is allowed, also outside the trip dates or in the future (e.g. a deposit paid before the trip).
_Avoid_: Transaction date, booking date

**Expense** (PL: Wydatek):
A payment made by one or more payers, split into members' shares.
_Avoid_: Bill, transaction, cost

**Income** (PL: Wpływ):
Money received by a member that belongs to several members (e.g. a deposit refund); the reverse of an expense. The members who received the money are its recipients.
_Avoid_: Negative expense, refund (as a type)

**Settlement** (PL: Spłata):
A transfer of money from one member to another to even out balances. It may be in a foreign currency, with a frozen rate like any other entry.
_Avoid_: Payment, transfer (as a type)

**Linked settlement** (PL: Spłata za wydatek):
A settlement tied to one expense, recording that a participant paid back (part of) their share of it to a payer. It is still an ordinary settlement in balances and the settle-up. At most one expense per settlement.
_Avoid_: Refund, repayment (as a separate type)

**Paid-back status** (PL: Zwrócone / Częściowo zwrócone / Do zwrotu):
Whether a participant has returned their share of an expense, derived from all their linked settlements to that expense, whoever received them: paid back, partly paid back, or owes. It follows later edits of the expense; paying back more than the share is still "paid back". The payers' own shares have none.
_Avoid_: Paid flag, settled (for a single share)

**Payer** (PL: Płatnik):
A member who paid (all or part of) an expense.
_Avoid_: Buyer, purchaser

**Share** (PL: Udział):
The part of an expense or income that falls to a given member.
_Avoid_: Split (for a single member's part), portion, cut

**Split mode** (PL: Tryb podziału):
How an entry's amount is divided into shares: equally, by exact amounts, by weights, or "common + personal".
_Avoid_: Split type, method

**Personal item** (PL: Pozycja osobista):
A part of an expense assigned entirely to one member, excluded from the common split.
_Avoid_: Exception, exclusion

**Balance** (PL: Saldo):
The difference between what a member paid and what they consumed, in the group's base currency.
_Avoid_: Debt, net

**Balance with a person** (PL: Saldo z osobą):
What a person and I still pay each other according to the settle-up of each active group we share, summed per base currency and never converted.
_Avoid_: Debt, total debt, friend balance

**Consumption** (PL: Konsumpcja):
The sum of a member's shares over a given period (e.g. a day).
_Avoid_: Member's expenses (confused with what they paid)

**Settle-up** (PL: Rozliczenie):
The set of suggested settlements that brings all balances to zero.
_Avoid_: Summary, reconciliation

**Settle-up summary** (PL: Podsumowanie rozliczenia):
A plain-text message describing a group's current settle-up — who pays whom, how much, and for what — meant to be sent through any messenger or pasted by hand. Shared or copied from the balance drawer.
_Avoid_: Report, invoice, reminder

**Base currency** (PL: Waluta bazowa):
The group's currency, in which balances and the settle-up are computed.
_Avoid_: Default currency, main currency

**Frozen rate** (PL: Zamrożony kurs):
The rate for converting an expense's currency to the base currency, fixed when the expense is added.
_Avoid_: Current rate, live rate

**Payout details** (PL: Dane do spłaty):
A user's bank account number or BLIK phone number, visible to members of shared groups.

## State and history

**Change history** (PL: Historia zmian):
A record of every change in a group (who, what, when) that allows undoing it.
_Avoid_: Log, audit (in the UI)

**Archiving** (PL: Archiwizacja):
Putting a group into a read-only state.
_Avoid_: Closing, deletion

**Conflict** (PL: Konflikt):
A situation where an offline change targets a version of an expense that has meanwhile changed on the server.

## Monetisation

**Entitlement** (PL: Uprawnienie):
A right a user holds independently of groups, granted by an admin, a purchase or the free trial, optionally until a date.
_Avoid_: Role, plan, feature flag

**Ad-free user** (PL: Konto bez reklam):
A user holding the ad-free entitlement. A person without an account is never one.
_Avoid_: VIP, subscriber

**Premium access** (PL: Dostęp premium; the offer is called "Tabwick Premium"):
What a user holding the premium entitlement has: every premium feature, and no ads. Bought once, granted by an admin, or had during the free trial.
_Avoid_: Subscription, plan, pro

**Premium feature** (PL: Funkcja premium):
A feature that needs premium access, e.g. receipt reading.

**Free trial** (PL: Okres próbny):
14 days of premium access, started by the user, once per account.

## Look and feel

**Theme** (PL: Motyw):
A set of look-and-feel tokens: Fresh or Classic, each in a light and dark variant. Chosen per user.
_Avoid_: Skin, style, layout
