# Tabwick — product specification

> The app is called **Tabwick**, domain `tabwick.app` ([ADR-0022](./adr/0022-app-name-tabwick-and-domain-tabwick-app.md)). `split-pay` remains the repo and internal working name.
> Domain vocabulary: [GLOSSARY.md](../GLOSSARY.md). Key architecture decisions: [docs/adr/](./adr/).

## Goal

A mobile app (iOS + Android) for splitting expenses between friends — from a single bill ("pizza on Friday") to a multi-day **trip** where someone else does the shared shopping every day. The app splits expenses automatically, shows who spent how much on each day and computes the minimum number of transfers needed to settle up.

Not every participant will install the app — hence **members without an account**, whose expenses are entered by others, and a view-only **web interface**.

## Product character

- A public product in the App Store and Google Play, but the MVP is designed for "friends" scale — no building scalability up front.
- From the start we meet store and EU law requirements: privacy policy, terms of service (DSA — reporting procedure), in-app account deletion, content reporting. The privacy policy lists our processors, including Cloudflare (US; DPA, Data Privacy Framework, EU-jurisdiction buckets) and Zoho (ZeptoMail, sign-in code emails; EU data centre).
- Free, with ads and an optional one-time purchase of **premium access** (see [Premium](#premium)). Ads: AdMob in the native app only, gated by a build switch, the remote `ads` flag and the viewer ([ADR-0027](./adr/0027-ads-via-admob-with-entitlements.md); see [Ads](#ads)). **Ad-free users** (users an admin granted the ad-free entitlement) and users with premium access see none. Support via GitHub Sponsors — link **only on the web and in the README**, not in the mobile app (review rejection risk, [ADR-0011](./adr/0011-github-sponsors-outside-the-app.md)). In the app, an "About" section without a clickable payment link.
- A simple feature flags mechanism in the code from the start, so paid features can be added without a rebuild. The `ads` flag is a kill switch: turning it off hides ads without a new build.

## Domain model (summary)

- The only container is a **Group** with an optional date range. A group with dates = a trip; without dates = e.g. a shared flat. A **quick bill** is a group with a single expense, created from one sheet in a single step ([ADR-0002](./adr/0002-group-as-the-only-container.md)).
- A group has **members** — with or without an account. Any member can add a member without an account; later someone can **claim** them ([ADR-0007](./adr/0007-members-without-account-and-claiming.md)).
- On a trip every member has an **attendance** (one or more ranges of days — a member can leave and come back). The default split of an expense covers the members present on the expense's date.
- A group contains **expenses**, **incomes** and **settlements**.
- A **local group** is a group that lives only on the device where it was created, usable without an account ([ADR-0021](./adr/0021-local-groups-without-an-account.md)). See [Local groups](#local-groups-without-an-account).

## Data model

Confirmed decisions about the shapes in `packages/shared` (the source of truth for the split logic, [ADR-0016](./adr/0016-split-spec-as-source-of-truth.md)).

- **Attendance** is a non-empty list of day ranges, or `null` = present for the whole trip ([ADR-0018](./adr/0018-attendance-as-a-list-of-ranges.md)). A range is `{ from, to }` — local calendar dates (`YYYY-MM-DD`), inclusive on both ends, `from <= to`. Only the canonical form is accepted: sorted by `from`, no overlapping and no touching ranges (`1–3` + `4–5` is stored as `1–5`), at least one range. `normalizeAttendance` turns any list of ranges (e.g. from the per-day grid) into that form; the UI calls it before saving. Attendance is not checked against the trip dates — days outside the trip are allowed and the UI clips them for display.
- **Presence and default participants**: a member is present on a date when their attendance is `null` or some range contains the date. The default split participants are resolved to a `memberIds` list when the entry is created; later attendance changes do not touch existing entries (ADR-0016). If nobody is present on the entry's date, the default split covers all members.
- **Added by**: an entry stores the member who added it (as well as the user), so "added by" survives account deletion and shows that member's current name ([ADR-0019](./adr/0019-account-deletion-keeps-name-by-default.md)).
- **Shares mode** weights are integers 1–1000. A "half portion" is expressed as a ratio (1:2). A member with no share is simply not listed.
- **Income** has a `recipients` list (who received the money) instead of `payers`.
- **Settlement** carries `currency` and a frozen `rateToBase` like other entries, so it can be in a foreign currency.
- **Linked settlement**: a settlement may carry an optional `expenseId` pointing to one expense (never an income), recording that its `from` paid back their share ([ADR-0025](./adr/0025-paid-back-as-a-linked-settlement.md)). Ledger, settle-up and stats ignore it. A participant's **paid-back status** (payers have none) compares the sum of **all** their settlements linked to the expense, whoever received them, with their share in the base currency (frozen rate): owes, partly paid back, or paid back (paying back more is still paid back). It is computed, never stored, and follows later edits of the expense. Deleting the expense keeps its linked settlements as plain settlements; restoring it restores the link.
- **Categories**: `groceries, food, transport, fuel, accommodation, alcohol, entertainment, other`. Category is required in the model, with `other` as the default; "optional" means the UI doesn't force a choice.
- **Daily stats**: an income reduces the recipient's `paid` and the participants' `consumed` on its date. Invariant: Σ(paid − consumed) over all days = balance excluding settlements.
- **Pairwise settle-up** (debt simplification off) with multiple payers allocates each consumer's share among the payers in proportion to what each paid.
- **Remainders**: leftover minor units are assigned by largest remainder, ties broken by ascending member id — deterministic.
- **Rates**: an entry in the base currency must have rate exactly 1. The rate is stored as a decimal string, conversion uses BigInt, and rounding is half away from zero ([ADR-0003](./adr/0003-amounts-in-minor-units.md), ADR-0016).
- **Archived group** is fully read-only: no adding, editing or deleting entries, settlements included. Unarchive to change anything.

## Permissions

- Every group member can add, edit and delete any expense, income and settlement, and rename any member without an account. A member with an account can be renamed only by its own user. No roles ([ADR-0008](./adr/0008-no-roles-full-change-history.md)).
- Every member can **remove another member's account from the group** ("Usuń z grupy"), except the owner's member (see [Group and account lifecycle](#group-and-account-lifecycle)).
- Every change goes into the **change history** (who, what, when) with the ability to undo. The exception is an admin's redaction of reported content, which also scrubs the old text from the history and cannot be undone (see [Reporting and moderation](#reporting-and-moderation)).
- The **owner** has only one extra permission: permanently deleting the group. The owner's member also cannot be removed from the group by others.

## Expenses and splitting

### Amount model

- Amounts are integers in the currency's smallest unit (grosze/cents; supports currencies with 0 and 3 decimal places). Zero floats ([ADR-0003](./adr/0003-amounts-in-minor-units.md)).
- The division remainder (e.g. 100 PLN / 3) is assigned deterministically (e.g. by member ID order) — identical results on the phone, on the web and on the server.
- All split and settlement logic consists of pure functions in `packages/shared`, the most heavily tested part of the system.

### Expense

- Fields: title, amount, currency, date, category (optional), **list of payers with amounts**, **list of shares**, optional receipt photo.
- Multiple payers are in the data model from the start; in the UI one payer by default, "multiple payers" behind an advanced option ([ADR-0004](./adr/0004-expense-with-payers-and-shares-lists.md)).

### Split modes (MVP)

1. **Equal** among selected members (default: those present on the expense's date).
2. **Exact amounts**.
3. **Shares / weights** (e.g. 2:1:1).
4. **Common + personal**: the total amount minus personal items assigned to specific people, the rest split equally (e.g. "Tomek's personal items: 24 PLN").

Percentages — no (they are shares in another form). Splitting by what is on the receipt: see [Amounts on the receipt photo](#amounts-on-the-receipt-photo).

### Amounts on the receipt photo

From the receipt in the expense form (add and edit, expenses only), "Rozpisz kwoty na zdjęciu" opens the photo full screen ([ADR-0036](./adr/0036-receipt-reading-with-ovhcloud-ai-endpoints.md)).

- **By hand**: pick a person, tap the photo next to an amount and type it. An amount can be shared evenly by several people or split into different amounts.
- **Receipt reading** ("Odczytaj kwoty"): a vision model proposes the receipt lines with their place on the photo and a name in the app's language. Tapping a line gives it to the picked person. Lines the model wasn't sure of are marked. When the lines don't add up to the total, the screen says so and offers a correction. The photo is sent only after the tap, and the screen says where it goes.
- **Unassigned part** ("Nieprzypisane"): split equally among the form's participants, or covered by the payer.
- The result is an ordinary **common + personal** split, so older app versions show it. The items themselves are not saved: they stay while the form is open.
- A receipt in another currency switches the entry's currency. A total already typed in the same currency is kept, and the printed one is offered.
- Limits (`RECEIPT_READING_LIMITS` in `@split-pay/shared`): 20 readings per account and 500 of all accounts together in any 24 hours; the API can be configured otherwise (`RECEIPT_READINGS_*`). Failed readings count. Reading is shown only when the API has a receipt reader (`receiptReading` in `/flags`); typing by hand works without it. Not available in local groups, which have no photos.
- Reading is a **premium feature**: without premium access the panel says so and opens the premium screen. Typing by hand is free.

### Income

A reversed expense: someone received money belonging to several people (deposit refund, sale of a shared item).

### Categories

A fixed, translated list with icons (food, transport, accommodation, alcohol, fuel, other…). Optional in the UI (no forced choice); "other" by default or a suggestion based on the title. Every entry still has a category in the data model — see [Data model](#data-model). Custom categories per group — v2.

### Currencies

- A group has a **base currency**; an expense can be in any currency.
- The rate is **frozen** when the expense is added, and can be edited manually.
- A single rate source: the ECB via Frankfurter (self-hostable). The server fetches rates once a day and caches them ([ADR-0014](./adr/0014-single-exchange-rate-source-ecb.md)).
- Offline: the last known rate from the phone's cache.

## Settle-up

- Each member's **balance** in the group's base currency.
- **Debt simplification** (minimum number of transfers) enabled by default, toggle in Group info → settings.
- A **settlement** is recorded as a separate operation type.
- A settlement can be tied to one expense ("Za co?") to record that a participant paid back their share of it. It stays an ordinary settlement for balances and the settle-up; with debt simplification on, it need not match any suggested transfer. The settle-up summary is unchanged.
- **Balance with a person** ([ADR-0035](./adr/0035-balance-with-a-person-across-groups.md)): what another user and I pay each other across the active groups we share: the settle-up transfers between us, summed per base currency, never converted. Archived groups don't count. It can be settled with one transfer outside the app: "Zapisz spłatę" / "Oddaj" records an ordinary settlement in each of those groups, all or none, and is refused when an amount has changed since it was shown. "Cofnij" deletes them again. Needs an account and a connection.
- Optional **payout details** in the profile (bank account number, BLIK phone number) — visible only to members of shared groups, with a "copy" button. No payment integration.
- A **settle-up summary** ("Podsumowanie rozliczenia") in the balance **drawer** of every group (local and synced) — the drawer listing balances and suggested transfers (see Conversation); it is group-wide, so the single-transfer "Oddaj" / "Inna spłata" sheet does not carry it: a plain-text message generated by a pure function in `packages/shared`, in the sender's UI language with `Intl` formatting:
  - a header with the group name and the list of expenses with their amounts (the whole group);
  - the transfers still to make after recorded settlements ("Tomek → Kasia: 42,50 zł");
  - in synced groups, the recipient's payout details under their transfer, when they have them.
  - "Udostępnij" opens the system share sheet (SMS, WhatsApp, Messenger…); "Kopiuj" copies the text to the clipboard. Both are inactive when every balance is zero.

  ```
  Weekend w Zakopanem
  Pizza 120,00 zł · Taksówka 45,00 zł

  Tomek → Kasia: 42,50 zł
  Ania → Kasia: 12,00 zł
  ```

## Statistics

- A **days × people** table: how much each person spent (paid) and consumed (sum of shares) on each day.
- Breakdown by category. Incomes reduce their category's total; a category totalling 0 is hidden.
- Members who left the group are shown together in a "Poza grupą" ("Former members") column.
- Stats refresh when the screen is opened again (no realtime in the MVP).

## Members without an account, invitations, sharing

- A **group link** (secret token) sent via the system share sheet (WhatsApp, Messenger, SMS…) + a **QR code** to show in person. No sending emails/SMS from the server in the MVP ([ADR-0009](./adr/0009-sharing-via-link.md)).
- The link is a universal link / app link:
  - app installed → join screen: "Jesteś jednym z nich?" ("Are you one of them?" — a list of members without an account) or "Dołącz jako nowa osoba" ("Join as a new person");
  - no app → **group preview** (see Web interface) + a "download the app" button.
- **Claiming** a member without an account: assigns the whole history to the account. The other members get a notification ("Przejęcie profilu Tomek: Tomek" — "Tomek profile claimed by Tomek"), and anyone can undo it — from the long-press menu on that system message or from the change history.
- Optionally a **personal claim link** for a specific member without an account ("Send Tomek his link"). Without the app it opens the same group preview of the whole group as the group link (it reveals nothing more), with that member highlighted: "To Twój profil — przejmij go w aplikacji".
- The group link can be **revoked** and a new one generated.

## Local groups (without an account)

([ADR-0021](./adr/0021-local-groups-without-an-account.md))

- The sign-in screen has "Kontynuuj bez konta" (iOS and Android only — not on the web). It leads to the inbox with local groups and a persistent "Zaloguj się, by zapraszać znajomych" banner.
- A **local group** ("Grupa lokalna", badge "Tylko na tym telefonie") lives only in a device database, separate from any user's cache; it is never sent to the server. A quick bill can be local too.
- Everyone in it is typed in by hand (members without an account). The **device member** ("Ja") is the "me" of the group: its name is asked once per device (on the first local group) and used in each later one without asking; renaming it in one group doesn't change the others.
- Available: any number of entries, all split modes, multiple payers, incomes, settlements, balances, settle-up and the settle-up summary.
- Not available: currencies other than the base currency (chosen freely at creation; no conversion), receipt photos, change history, trip dates and attendance, archiving, reminders and push, payout details, group link and QR, claiming, statistics (computed by the server), leaving the group (deleting it is the only way out).
- Deleting a local group needs a confirmation, is immediate and cannot be undone (there is no owner).
- A clear "Dane są tylko na tym telefonie" notice when the first local group is created and in Group info. No backup or export.
- A group link opened without an account is not lost: the app asks to sign in ("Zaloguj się, by dołączyć do grupy") and opens the join screen right after.
- Signing in keeps existing local groups next to synced ones; once signed in, new groups are always synced. Signing out deletes the account's cache but keeps local groups (they belong to the device).

## Web interface

- `tabwick.app` serves two things ([ADR-0024](./adr/0024-website-and-group-links-on-the-main-domain.md)):
  - **The website**: a static Astro site (`apps/website`) with the landing page, a six-step guide (`/how-it-works`, matching "Jak to działa" in the app and valid for older app versions), privacy policy and terms of service. English at the root (`/`, `/privacy`, `/terms`), Polish under `/pl/`, linked with `hreflang`, with no language redirect. It is crawlable, with title, description and Open Graph meta. The landing page has a one-line pitch, a few feature points, App Store / Google Play buttons (hidden when their URL is not configured), the GitHub Sponsors link and legal links in the footer.
  - **The group preview** at `/g/<token>`: the same Expo app with a web target (Expo Router), in SPA mode (`web.output: "single"`). Unistyles does not work with static rendering without additional SSR configuration, and the SPA needs no SEO. The website forwards only `/g/*`, the admin panel's paths (`/sign-in`, `/admin`, `/blocked`), the SPA's assets and the association files to it.
- **Sign-in on the web only for the admin panel** ([ADR-0028](./adr/0028-admin-panel-on-the-web.md)). `/admin` (signed out → `/sign-in`) is the admin panel; a sign-in code requested from the web is sent only to admin emails, with an identical response either way. A signed-in non-admin sees only "Panel administratora jest dostępny tylko dla administratorów" with sign-out and "Pobierz aplikację"; a blocked account sees "Konto zablokowane" with sign-out only. The app's other routes cannot be reached: the server serves the website's 404 page for them, and inside the SPA any route other than `g/*`, `/sign-in`, `/admin` and `/blocked` reloads to `/`.
- Access via the group link, without logging in. The web does **not** show the Conversation: a chat reads poorly on a wide screen and depends on knowing who "me" is, which a visitor from a link has not said. It shows the **group preview** — a formal, read-only statement in one centred column of limited width, the same layout at every width (on a narrow screen table rows wrap to two lines):
  1. **Header**: group name, emoji, date range, number of members, total of expenses; a "Statystyki" link opens Stats.
  2. **Settle-up**, on the page (no drawer): the suggested transfers ("Ania → Bartek 412,30 zł"), respecting the group's debt simplification setting, and every member's balance in the base currency. No payout details (the link is anonymous and can be forwarded) and no actions ("Oddaj", "Przypomnij", "Inna spłata").
  3. **Entries**: one table of all entries ordered by entry date ascending, with a header per day carrying that day's total. A row shows the title with its category, the payer ("Ania + 1" for several payers) and the amount in the base currency, with the original amount below it for a foreign currency. A settlement is a distinct row ("Spłata: Tomek → Ania"), followed by its linked expense when it has one ("Spłata: Tomek → Ania · Pizza"; "· usunięty wydatek" once the expense is deleted); an income is marked as such and lists its recipients instead of a payer. Clicking a row opens the entry detail.
- An optional "this is me" — choosing a member from the balances list, remembered in the browser. It only highlights: that member's balance row and transfers, plus a "Twój udział" column in the entries table. Nothing asks for it up front and nothing depends on it. A personal claim link highlights its member the same way.
- No Group info, day strip or balance drawer on the web: members are in the balances, and the table scrolls.
- **Entry detail** on the web: the same sheet without the receipt photo, the change history link and "Edytuj". An expense shows every participant's paid-back status, read-only.
- **No photos and no editing.**
- Link previews (Open Graph) for messengers — a simple API endpoint.
- This is where (along with the README) the GitHub Sponsors link lives.

## Ads

([ADR-0027](./adr/0027-ads-via-admob-with-entitlements.md))

- **Placement**: one anchored adaptive banner at the bottom of the inbox. No banners in the Conversation, entry sheets, Group info, Activity, Stats or the admin panel; no interstitials. The slot stays collapsed until an ad loads and stays hidden after an error.
- **Who sees them**: only in builds made with ads (`EXPO_PUBLIC_ADS_ENABLED`) and while the `ads` flag is on. People without an account always see them; a user sees none while holding the ad-free entitlement (an **ad-free user**) or premium access. Until `/me` has answered once, a signed-in user sees no ads.
- **Consent**: Google UMP, gathered only for people who would see ads, after the first render (never blocking startup), retried after a failure. Ads are requested only when UMP allows it. On iOS, ATT is covered by the UMP IDFA explainer.
- **Privacy options**: when UMP requires the entry, users find it in Profile and people without an account in Settings (the gear in the inbox header).
- **Admin**: an admin grants or revokes ad-free for a user in the admin panel (permanent grants).
- **No ads on the web** (group preview).

## Premium

([ADR-0037](./adr/0037-premium-access-one-time-purchase.md))

- **What it gives**: every premium feature (now: receipt reading) and no ads. Later premium features are included.
- **Price**: one purchase in the App Store or Google Play, no subscription. The price is set in the stores and the app shows it as the store gives it.
- **Free trial**: 14 days, once per account, started by a tap. Nothing is charged when it ends; premium features lock again and saved expenses stay.
- **Premium screen**: what premium gives, my access and until when, "Zacznij 14 dni za darmo", "Kup pełny dostęp", "Przywróć zakup". Opened from Profile ("Tabwick Premium") and from a locked premium feature.
- **Whose it is**: the Tabwick account's, on iOS and Android alike. Needs an account; not sold on the web.
- **Admin**: the panel's "Premium" section lists purchases and grants, and grants or takes back access by email. Trials are not listed.
- **Off** until the API has RevenueCat's keys (`premium` in `/flags`): then there is no premium screen and every feature is free.

## Photos

- Only: a **receipt photo** on an expense and a user **avatar**. A group has an emoji + color instead of a cover. No trip gallery.
- Storage: **Cloudflare R2** (S3-compatible, `eu` jurisdiction), private bucket, behind a provider-neutral object-storage port so the provider can be swapped by configuration ([ADR-0006](./adr/0006-private-photos-on-hetzner-object-storage.md), [ADR-0020](./adr/0020-object-storage-on-cloudflare-r2-behind-s3-port.md)).
- The database stores object keys, never URLs; the app only ever sees presigned URLs from the API.
- Upload directly from the phone via a presigned **PUT** URL (signed content type); the API only issues the URLs and checks the object's size and type before attaching it.
- On the phone: downscaling (e.g. 1600 px), compression, EXIF stripping (including GPS).
- Access only for group members via short-lived signed URLs. Logged-out web visitors do not see photos.
- Limits: file size, number of photos per expense, daily limit per account. MVP values (`PHOTO_LIMITS` in `@split-pay/shared`): 3 MB per photo, 5 receipt uploads per entry (retakes count; an entry shows one receipt), 50 uploads per account in 24 hours. Receipts are downscaled to 1600 px, avatars to 512 px.
- **Receipt check** ([ADR-0038](./adr/0038-receipt-photos-checked-by-a-vision-model.md)): a small copy of every receipt photo newly attached to an entry goes to a vision model. One that doesn't look like a receipt is reported to the admins; it stays visible, and only the person who added it sees that it waits for a moderator, until an admin confirms it or deletes it. No limit per account beyond the upload limits. The app asks for consent before the first receipt photo on a device; without it no photo can be added. Avatars are not checked.
- A "Report" button on a photo (see [Reporting and moderation](#reporting-and-moderation)).
- Retention: receipt photos deleted one year (365 days) after the group is archived, by a daily job; it also removes photos of deleted groups and uploads never attached to an entry or set as avatar within a day. Avatars are deleted with the account.
- CSAM scanning: **none in the MVP**; apply for Microsoft PhotoDNA at the public store launch.

## Reporting and moderation

([ADR-0028](./adr/0028-admin-panel-on-the-web.md), [ADR-0029](./adr/0029-blocks-keyed-by-email.md), [ADR-0030](./adr/0030-append-only-admin-action-log.md), [ADR-0032](./adr/0032-member-removal-is-not-a-ban-one-content-reports-table.md))

- **What can be reported in the app** (signed in, synced groups only — local groups have no reporting):
  - a **photo**: a receipt photo ("Zgłoś zdjęcie" in the photo viewer) or a member's avatar ("Zgłoś zdjęcie profilowe" in the member's sheet);
  - an **entry** (expense, income, settlement): its title;
  - a **member**: its name;
  - a **group**: its name and emoji.
- Every report entry point is the same quiet link with a flag, below the screen's buttons (#243).
- A report carries a reason (illegal content; nudity or sexual content; violence or graphic content; harassment or hate speech; violates someone's privacy; spam; other) and optional details (up to 1000 characters). It stores a **snapshot** of the reported text, so the admin sees what was reported even after it is edited, redacted or deleted. The same target can be reported again by the same person only after their previous report is resolved.
- The receipt check files reports too ([Photos](#photos)): reason "not a receipt", no reporter. Dismissing one ("Zdjęcie jest w porządku") clears the notice at the photo.
- Reports go to the **admin panel**, in the app (Profile) and in a browser at `/admin` (ADR-0028). The reported user is not notified. Anything else, or reports from people without the app, go by email to privacy@tabwick.app (terms → reporting).
- All kinds live in one `content_reports` table (it replaced `photo_reports`). The **reported user** is the account behind the target: the photo's uploader, the entry's author, the member's account, the group owner's account; there is none when that member has no account.
- **Admin actions** on a report:
  - **dismiss**;
  - **block the account** of the reported user (ADR-0029);
  - **delete the photo** (photo reports);
  - **redact** the text: an entry's title becomes "—"; a member's name is cleared to the "Usunięte konto" / "Deleted user" marker ([ADR-0019](./adr/0019-account-deletion-keeps-name-by-default.md)); a group's name becomes "—" and its emoji is reset.
- A redaction also scrubs the old text from the group's change history, so members cannot undo it; the admin cannot undo it either. Every admin action is recorded in the admin action log (ADR-0030).
- The admin panel also lists **in-app notices** for chosen app versions ([ADR-0033](./adr/0033-older-app-versions-version-headers-minimum-version-in-app-notices.md)), where an admin adds, edits and ends them.
- The admin panel shows **AI usage** (ADR-0036, ADR-0038): receipt readings and tokens in the last 24 hours against the limits, and in the last 30 days by day, model and account; receipt checks, those flagged and their tokens in the last 24 hours and 30 days.
- Moderation decisions send no notifications to the reporter, the reported user or the blocked user. A blocked user can still sign in, but sees only a "Konto zablokowane" screen whose only actions are signing out and account deletion ([ADR-0019](./adr/0019-account-deletion-keeps-name-by-default.md)).
- Moderation data after account deletion (#180): a report keeps its snapshot, without the link to the deleted account; a block keeps the normalized email until an admin unblocks it (the unblock deletes the row, ADR-0029); admin action log entries are deleted 12 months after they were written, by a daily job (ADR-0030).

## Feedback

- **"Podziel się opinią"** in Profile (signed in): a kind (new option; change or improvement; something doesn't work) and a text of up to 2000 characters, at most 10 a day per account. The form says that the text may be published on GitHub without the author. It is separate from [reporting content](#reporting-and-moderation).
- Open feedback is listed in the admin panel with its author's email and the app version. Nothing leaves the API until an admin acts:
  - **send to GitHub**: the admin edits the title and body, and the API creates an issue labelled `needs-triage` and `enhancement` or `bug`. It adds the app version and platform, never the author, and breaks `@mentions` so nobody is notified. Sending the same feedback twice at once makes one issue;
  - **dismiss**.
- Both close the feedback and go to the admin action log ([ADR-0030](./adr/0030-append-only-admin-action-log.md)), with the issue's address. The author is not notified.
- Without `GITHUB_ISSUES_TOKEN` on the API, feedback can only be read and dismissed.
- Feedback is deleted with its author's account; an issue made from it stays.

## Group and account lifecycle

- **"Opuść grupę"** in Group info, above archive / delete. You cannot leave a group with a non-zero balance (warning + block). Leaving keeps your member as a member without an account (same name), so entries and balances stay intact and it can be claimed again.
- **"Usuń z grupy"** in a member's sheet in Group info: any member can remove another member's account from the group, except the owner's member ([ADR-0032](./adr/0032-member-removal-is-not-a-ban-one-content-reports-table.md)). The outcome is the same as leaving: the member stays as a member without an account with the same name, so entries and balances stay intact. Unlike leaving, it is allowed with a non-zero balance. It is recorded in the change history. The removed user loses access to the group and its notifications. It is **not a ban**: they can rejoin or claim the member again through the group link unless a member revokes it; the admin block is the ban.
- A group can be **archived** (read-only) and unarchived by any member. In an archived group only leaving, permanent deletion, revoking the group link and the notifications toggle still work; everything else requires unarchiving.
- Only the owner can permanently delete a group. Ownership follows the owner's member (claiming it makes you the owner). If the owner member has no account — the owner deleted their account or left — every member may delete the group.
- **Account deletion** (Apple requirement, GDPR) offers two choices ([ADR-0010](./adr/0010-account-deletion-turns-into-member-without-account.md), [ADR-0019](./adr/0019-account-deletion-keeps-name-by-default.md)):
  - **"Usuń konto"** (default): email, sign-in methods, avatar and payout details are removed; in every group the user becomes an ordinary member without an account with their **last name**.
  - **"Usuń konto i moją nazwę z grup"**: the same, and the name is cleared. A cleared name is stored as a marker, not text, and each viewer sees "Usunięte konto" / "Deleted user" in their own language.
  - Either way, other people's expenses and balances remain, any member can rename the member, and it can be claimed again. No masked names (e.g. "T…ek").

## Offline

([ADR-0005](./adr/0005-offline-outbox-and-delta-sync.md))

- **Adding** expenses offline: every member (IDs generated on the phone — UUID — so adding causes no conflicts).
- **Editing / deleting** offline: only expenses you added yourself. Others' expenses are read-only offline.
- Every expense has a version number; on conflict the server does not overwrite, the user chooses "keep my / their version".
- Local SQLite (expo-sqlite + Drizzle) as a persistent cache + operation queue (outbox). Sync: send the outbox, then pull changes since `updatedAt` (delta sync per group).
- Local groups use a separate device database with the same schema, written directly — no outbox and no sync ([ADR-0021](./adr/0021-local-groups-without-an-account.md)).

## Notifications and refreshing

- Push via Expo Push (APNs + FCM): a new expense I take part in, editing/deleting such an expense, a settlement in my favor (with the linked expense's title, e.g. "Tomek: spłata dla Ciebie · 25,00 zł · Pizza"), a manual "nudge" about a balance. A nudge from the balance with a person is one push with the net amount; it counts as that day's nudge in every group they owe me in.
- Notification grouping ("Kasia added 3 expenses").
- Can be disabled globally and per group.
- No realtime (WebSocket/SSE) in the MVP: refresh on entering a screen, pull-to-refresh, silent pushes triggering sync.

## Look and feel

- Two themes: **Fresh** (youthful: vivid colors, larger corner radii, emoji, micro-animations) and **Classic** (subdued), each light and dark — 4 variants.
- Toggle per user. The same screen layout in both themes — they differ only in tokens.
- Custom, minimalist components. RTL-safe styles (`start`/`end`, not `left`/`right`) from day one.
- **Form fields mirror the data model** — one field per value, across the whole app. No free-text parsing into several fields ([ADR-0017](./adr/0017-chat-style-navigation.md)).
- Own bubbles: Fresh — accent fill with on-accent text; Classic — tinted surface with a border. Category icons: emoji in Fresh, monochrome [Lucide](https://lucide.dev) glyphs in Classic, coloured by the theme.
- Interface controls (bell, more, clear, expand, check, camera, send, queued clock) are Lucide icons in both families, coloured and sized by the theme; group emoji are user content and stay emoji.
- All bubble text and pill colour pairs pass WCAG AA (4.5:1) in all 4 variants, checked by a test in `packages/ui`. Screen readers read a bubble as one element; Dynamic Type up to the largest size (amounts never truncate).

## Language

- MVP: **PL and EN**; any other system language falls back to EN. Eventually at least the 15 most popular languages (excluding Russian).
- ICU MessageFormat (plural forms), `Intl` for amounts and dates, Lingui (message extraction into PO catalogs).
- RTL tested when the first RTL language is added.
- Code, names and documentation in English; UI copy is Polish-first with i18n.
- **Gender-neutral copy**: the app doesn't know anyone's gender, so Polish copy uses impersonal or neutral forms everywhere ("Przejęcie profilu Tomek: Kasia", "Do oddania: 20 zł", "Rozliczono"), never masculine-by-default verbs or adjectives ("przejął", "jesteś winien", "rozliczony"). Names are never declined — they go after a colon or in the nominative, as in the change history ("Dołączenie do grupy: Kasia").
- System permission prompts (camera, photo library) are translated too (PL + EN, via `locales` in `app.json`).

## Navigation and screens

Expo Router, chat-style layout — no bottom tabs, no group tabs ([ADR-0017](./adr/0017-chat-style-navigation.md)).

**Inbox** (home)

- Groups sorted by **last activity** (latest entry created/edited; deleting or restoring an entry doesn't move the group); the preview shows the most recently added entry. Archived groups in a collapsed "Zarchiwizowane" section at the bottom.
- Each row shows my balance in the group's base currency: the amount in the balance banner's colour over "do oddania" / "należy ci się", or "rozliczone" at zero; nothing while the group has no entries. Computed by the API (`GET /groups`, `myBalance`), so offline it is the last synced one; on the device for a local group. No total across groups.
- **First steps**: before the first group the list shows three steps (create a group, add people, add an expense) instead of rows. No slides on launch and nothing to dismiss: the steps go away with the first group. Signed out it says to sign in before creating the group to invite with a link: a local group stays local.
- Unread: bold row + dot when others added entries since I last opened the group; no counters. "Last seen" stored locally on the device in the MVP.
- Search ("Szukaj grup i wydatków"): group names and entry titles across all groups; an entry result opens the Conversation scrolled to that bubble, highlighted. Runs locally on SQLite, so it works offline and needs no API endpoint.
- Header: people icon → **People** ("Osoby"); bell → **Activity** (feed of changes from all groups); avatar → **Profile** (theme, language, payout details, notifications, "Jak to działa", account deletion). All full screens. Without an account they are replaced by a gear → **Settings** (language, theme, ad privacy options, sign-in, "Jak to działa", about).
- Activity unread: the device stores when Activity was last opened; the bell shows a dot when others changed something since then.
- **"Nowy"** → sheet: **Szybki rachunek** or **Nowa grupa** (name, emoji/colour, optional dates).
- **Szybki rachunek** sheet: amount, title and "Z kim" (names as chips, each becomes a member without an account). Creates a group named after the title, with a 🧾 icon and a random colour, and its single expense: paid by me, equal split, dated today. In the inbox it looks like any other group. The currency defaults to the device region's currency (PLN if unknown) and can be changed in the sheet; no per-user default currency setting.

**People** ([ADR-0035](./adr/0035-balance-with-a-person-across-groups.md))

- **"Osoby"**: totals over **pinned people** ("Należy ci się", "Do oddania", per currency) and the list of them with the balance with each. Before the first pin it says what pinning is for. Needs a connection.
- **"Przypnij osobę"** sheet: every user I share an active group with; members without an account are named below with the reason they can't be pinned. Pinning is private: no request, no notification.
- **A person**: one card per currency with the net amount and the groups it adds up from (tap → that group's balance drawer), "Zapisz spłatę" / "Oddaj" / "Wyrównaj" and "Przypomnij" (once per 24 h); then the shared groups with nothing between us. The settle sheet shows their payout details when I pay, and what it records in each group.

**Conversation** (group screen)

- Entries as bubbles from their payers, ordered by **entry date**, then creation time within a day. Opens at the bottom (newest); sticky day separators with the group's daily total (net: incomes reduce it; hidden when ≤ 0); tapping a separator opens a day strip to jump to a day; virtualized list.
- Without entries it says what the composer records (paid by me, split equally) and that "+" is for anything else; an archived group shows only "Brak wpisów".
- Day strip: a group with dates shows every day of the range (days without entries greyed out); a group without dates shows only days with entries. A new entry outside the viewport → scroll to it and highlight briefly.
- Current state only: edited bubbles marked "edytowano"; edits and deletions are not messages. System messages only for settlements and claims. A settlement message names its linked expense: "Spłata: Tomek → Ania · 25,00 zł · Pizza"; once the expense is deleted it reads "· usunięty wydatek". Expense bubbles carry no paid-back indicator.
- Bubble side: end edge when I am among the payers (income: the recipients), start edge otherwise; mirrors in RTL. Multiple payers: "Kasia + 2", avatar of the largest payer.
- Bubble content: title (max 2 lines), amount (foreign currency: original large, base "≈" small), category icon, receipt thumbnail, "twój udział …"; income → "↓ Wpływ" and the positive colour. Tap → entry detail.
- **Entry detail** — a read-only sheet: title, category, date, amount (entry currency + base currency with the rate), payers with amounts, every member's share and the split mode, receipt photo, who added it and when, "edytowano" with a link to the entry's change history. "Edytuj" opens the full form. An expense adds **"Zwroty"**: each participant's paid-back status ("Do zwrotu" / "Częściowo zwrócone · zostało X" / "Zwrócone", with "nadpłata X" when over) and, while something is left, **"Oznacz jako zwrócone"**: the settle sheet prefilled with from = that participant, to = the largest payer, "Za co?" = this expense and amount = the remaining share (editable). A settlement shows "Za co" with its linked expense.
- Long-press: Edytuj, Usuń, Historia, Kopiuj kwotę. After Usuń a "Cofnij" snackbar restores the just-deleted entry; older changes are undone from the change history. Deleting an expense with linked settlements says in the snackbar that they stay ("Usunięto: Pizza. Spłaty za ten wydatek zostają.").
- Outbox state: 🕓 while queued, nothing once synced, red **!** on failure or conflict → retry or "keep my / their version".
- Push notifications and Activity items open the Conversation scrolled to the bubble, highlighted.
- **Balance banner** on top → **drawer** with balances and suggested transfers. My transfer: **"Oddaj"** → recipient's payout details with copy buttons, editable prefilled amount, "Zapisz spłatę" (posts a settlement message). A transfer owed to me: **"Przypomnij"** (nudge) — hidden for members without an account (no push); once per 24 h per member and group, until then disabled with "przypomniano dziś". **"Inna spłata"** at the bottom of the drawer opens the same sheet with from / to / amount pickers, for a settlement outside the suggested transfers. The drawer also holds the **settle-up summary** actions "Udostępnij" and "Kopiuj" (see Settle-up). The settle sheet ("Oddaj", "Inna spłata", "Oznacz jako zwrócone", and "Edytuj" on a settlement) has an optional **"Za co?"** field: none by default (a plain settlement), or one expense picked from the open shares, meaning expenses where from is a participant, to is a payer and part of the share is still unpaid, newest first, filtered by the chosen from / to, all of them when neither is chosen. Picking one fills from / to / amount; changing from / to so the expense no longer fits clears it.
- Archived group: the composer is replaced by a "Grupa zarchiwizowana" bar; long-press offers only Historia and Kopiuj kwotę; the drawer hides "Oddaj", "Inna spłata" and "Przypomnij"; expense detail hides "Oznacz jako zwrócone".

**"Jak to działa"** — the basics on one screen: group, people, sharing the group, connecting a person with an account (new, or already typed in), expense, corrections, settling up. Opened from Profile and, without an account, from Settings. The website has the same guide at `/how-it-works`, also for older app versions.

**Group info** — tapping the group header or `⋯`: members and members without an account (with attendance; a member's sheet offers "Usuń z grupy" for another member's account), group link + QR, **Stats** (days × people table, categories), change history, settings (debt simplification, base currency, dates, notifications), "Opuść grupę", archive / delete.

**Adding an expense** — the key flow, goal: **3 taps + amount**.

- Composer at the bottom of the Conversation: **amount** (numeric keyboard, comma or dot, decimals limited to the base currency's minor digits, currency as a label) and **title**. Tapping the composer focuses amount first (no autofocus when the Conversation opens — the keyboard would cover the list), "next" moves to title; send enabled when amount > 0 and title is non-empty.
- Send creates an expense: paid by me, on the default date, split equally among members present that day.
- **Default date** (composer and full form): today; if today is outside the trip's date range, the nearest day of the range. That day also determines who is present.
- Category is not a composer field: suggested from the title on send (default "other", pure function in `packages/shared`), shown as the bubble's icon.
- **"+"** opens the **full expense form** as a sheet, prefilled with the composer's amount and title: payer, date, participants, split modes, multiple payers, income, currency with frozen rate, category, receipt. Dismissing without saving puts the values back in the composer. **📷** takes the receipt photo first, then opens the same form. The full form is also the edit screen. It fits one screen: amount, currency and title are typed in place; payers, split, category, date and receipt are rows that show their value and open a panel over the form. A row also says what doesn't add up ("Brakuje 20,00 zł"), and "Zapisz" stays at the top.

## Technical architecture

([ADR-0001](./adr/0001-typescript-across-the-stack.md), [ADR-0012](./adr/0012-self-hosting-on-coolify.md), [ADR-0013](./adr/0013-hono-rest-instead-of-trpc.md), [ADR-0020](./adr/0020-object-storage-on-cloudflare-r2-behind-s3-port.md))

| Area | Choice |
| --- | --- |
| Monorepo | pnpm + Turborepo |
| `apps/mobile` | Expo (React Native) + Expo Router, iOS/Android/web target |
| `apps/api` | Hono + Zod (`@hono/zod-validator`), REST, shared `hc` client |
| `packages/shared` | types, Zod schemas, split and settlement logic (pure functions + tests) |
| `packages/ui` | design tokens, 4 themes |
| Database | PostgreSQL + Drizzle |
| Auth | Better Auth: Sign in with Apple, Google, email OTP (no passwords); token in SecureStore |
| OTP emails | Zoho ZeptoMail (EU data centre), HTTP Send Mail API behind the `OtpSender` port ([ADR-0023](./adr/0023-otp-emails-via-zeptomail-http-api.md)) |
| App data | TanStack Query + expo-sqlite/Drizzle (cache + outbox) |
| Styling | Unistyles 3 |
| File storage | Cloudflare R2 (S3-compatible, EU jurisdiction); RustFS locally (`compose.yaml`) |
| Push | Expo Push |
| Errors | Sentry (free plan), no personal data |
| Analytics | none in the MVP |

### Infrastructure

- Hetzner VPS (basic, e.g. CX22) with Coolify, EU location.
- Staging and production as separate apps in Coolify; **a shared PostgreSQL instance, separate databases**.
- Cloudflare R2 set up at the start of the MVP: separate private buckets for staging and production (`eu` jurisdiction), a backup bucket, and API tokens scoped per bucket. The free tier is shared by the whole account.
- Database backup at least daily to the R2 backup bucket (a **different provider** than the VPS); restore tested.
- Coolify builds the API image from the Dockerfile: `main` → staging, tag → production. If the VPS runs out of RAM — build the image in GitHub Actions and push to GHCR.

### Repository and CI/CD

([ADR-0012](./adr/0012-self-hosting-on-coolify.md), [ADR-0015](./adr/0015-local-mobile-builds-linux-only-ci.md))

- **Public** repo on GitHub, AGPL license. Secrets only in Coolify and GitHub Secrets.
- GitHub Actions: Linux only — typecheck, lint, tests; Turborepo runs only changed packages; path filters; `concurrency: cancel-in-progress`.
- **Zero mobile builds in CI.** Builds locally on the MacBook (`expo run:ios --configuration Release` / `eas build --local`), distribution via fastlane or Xcode → TestFlight / Google Play.
- OTA: expo-updates + free EAS Update (publish from the laptop); a self-hosted update server only if limits become a problem.

## Scope

### MVP

- Auth (Apple, Google, email OTP)
- Groups with optional dates, attendance per day, quick bill
- Members without an account, claiming, group link + QR
- Expenses: equal, exact amounts, shares, common + personal, multiple payers; incomes
- Multi-currency with a frozen rate
- Balances, debt simplification, settlements, payout details, settle-up summary
- Balance with a person across groups, pinned people ([ADR-0035](./adr/0035-balance-with-a-person-across-groups.md))
- Local groups without an account (device only)
- Days × people stats, categories
- Receipt photo, avatar
- Amounts on the receipt photo, receipt reading (1.2.0)
- View-only web
- Chat-style layout: inbox, Conversation, Group info ([ADR-0017](./adr/0017-chat-style-navigation.md))
- Search, unread markers, day strip
- Fresh / Classic × light / dark themes
- Accessibility: screen-reader labels, Dynamic Type, WCAG AA contrast
- PL + EN
- Offline (outbox)
- Push
- Change history with undo
- Group archiving, account deletion
- Content reporting, admin panel, terms of service, privacy policy

### v2

- Saving the receipt lines with the expense
- Custom categories per group
- CSV / PDF export
- More languages (up to 15+), RTL
- Recurring expenses (rent)
- PhotoDNA
- Realtime (if it turns out to be needed)
- Editing from the web for people without an account (if it turns out to be needed)
- Moving a local group to an account after signing in

### Out of scope

- Trip photo gallery, group covers from photos
- Payment / banking integrations
- Roles and permissions within a group
- Sending invitation emails/SMS from the server
- Full offline-first with CRDTs

## Open tasks

- [x] **App name and domain** — **Tabwick**, `tabwick.app`: `tabwick.app` (website + group links, [ADR-0024](./adr/0024-website-and-group-links-on-the-main-domain.md)), `api.tabwick.app` (API), bundle ID `app.tabwick` ([ADR-0022](./adr/0022-app-name-tabwick-and-domain-tabwick-app.md)).
- [ ] **PhotoDNA application** — at the public store launch.
- [x] Choose i18next vs Lingui — **Lingui** (#4).
- [x] Choose a provider for OTP emails — **Zoho ZeptoMail** (EU), HTTP API ([ADR-0023](./adr/0023-otp-emails-via-zeptomail-http-api.md), #32).
