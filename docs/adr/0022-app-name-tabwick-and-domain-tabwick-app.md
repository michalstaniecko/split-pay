# App name Tabwick, domain tabwick.app

The app is called **Tabwick** and its domain is **`tabwick.app`**. The name had to be settled before the first public release: the store bundle ID cannot change after publishing, and the domain is baked into group links (ADR-0009), so changing it later breaks invitations that were already sent. `split-pay` stays only as the repo and internal working name.

Tabwick is "tab" (the running bill a group shares: "put it on my tab") plus the English place-name ending "-wick" (Old English *wīc*, from Latin *vicus*, a settlement; cf. Warwick, Keswick). The first half says what the app settles; the second makes it sound like an established, friendly place. It is a coinage: no place or surname is called Tabwick. It is said "TAB-wick" in English and "TAB-vik" in Polish, with the same stress. It targets the global market: an English speaker reads it right away and it has no diacritics. It contains an "i", so the logo's tilted block becomes the i-dot.

Identifiers derived from the name:

| What | Value |
|---|---|
| Display name | Tabwick |
| Website and group links | `tabwick.app` (no `app.` subdomain, [ADR-0024](./0024-website-and-group-links-on-the-main-domain.md)) |
| API | `api.tabwick.app` |
| iOS bundle ID / Android package | `app.tabwick` |
| URL scheme | `tabwick://` |
| Store title | "Tabwick – Bill Splitter" (EN), "Tabwick – podział rachunków" (PL), set per storefront locale |
| Publisher / seller | iHumbak |

**Store listing.** The store title carries a descriptor for store search (ASO). The descriptor is plain description, not part of the name.

**Publisher.** iHumbak, the owner's business, is the publisher and seller name. It is not part of the app name, so the app and the company stay separate assets.

**No trademark of our own.** The owner does not file a TABWICK trademark. The legal question that remains is the other way round: not infringing others' marks and apps. A screen (2026-12-05) found no TABWICK mark, app, live company or live website, and no one-letter neighbour in Nice classes 9, 36 or 42. The neighbours to keep in view are the two unrelated **Tabwise** store apps (one a tip and bill splitter), **TABWRIGHT** (US class 42 application, restaurant point of sale, "TAB" disclaimed) and the crowded **TAB-** field in this category (TABELLO, TABBLE, KOTAB, TABS, the Tabby apps and the Tabby BNPL fintech).

## Considered Options

- **A Polish or Polish-leaning name**: rejected. The product targets the global market from the start; short Polish words were also already registered in all main TLDs.
- **An existing English word** (Quits, EvenUp, Dutchy, Settly, All Square…): rejected. The domains were taken across `.app`, `.com` and `.io`, and some names are taken by apps or companies.
- **A plainly descriptive name** ("Bill Splitter", "Splitchat"…): rejected. It gets lost among the many "split" apps in store search, every useful domain is taken, and the words cannot be kept from others. A distinctive name plus a descriptive store title gets the search benefit anyway.
- **A name derived from iHumbak** (e.g. Humbak): rejected. The `humb-` space is crowded in payments (HUMBL PAY), a whale says nothing about settling up, and the app and the company are easier to separate later as distinct assets.
- **Requiring `.com`**: rejected. `.app` is HTTPS-only by design, which suits universal links, and group links reach people by being shared, not typed, so a missing `.com` costs little.

## Consequences

- `tabwick.com` is held by someone else (no site). We don't depend on it and don't promise it anywhere; users who type `.com` reach nothing of ours.
- Without a registered mark, Tabwick cannot stop others using a similar name; the descriptive TAB- start would give a narrow scope even if filed. The owner accepts that.
- Known caveats, accepted: British readers may say "TAB-ick" with a silent w, as in Warwick; the British idiom "get on someone's wick" means "annoy someone" (a tease, not a blocker).
- Polish copy leaves the name undeclined ("w aplikacji Tabwick", "z Tabwick"): the genitive "Tabwicka" reads like a woman's surname (cf. Nowicka).
- Repo, package names (`@split-pay/*`), Coolify, R2 and Sentry resources keep the `split-pay` working name. They are internal and never seen by users.
- On-device storage keys keep the neutral `split-pay` / `splitpay` prefix (SQLite file names, secure-store and web storage prefixes, the background task name). They are never seen by users, and renaming them would drop existing sessions and local data.
- The staging domain `splitpay.on.ihumbak.website` stays for staging only; production uses `tabwick.app` and `api.tabwick.app`.
