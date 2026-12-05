# App name Rimbli, domain rimbli.app

The app is renamed from **Kwitz** to **Rimbli**, and its domain from `kwitz.app` to **`rimbli.app`**. This supersedes [ADR-0022](./0022-app-name-kwitz-and-domain-kwitz-app.md). The owner decided on 2026-12-05 (#123). A similarity screen of Kwitz found expense-splitting apps whose names sound like "kwits": **Quitt** (Tomorrow GmbH, iOS), **Quitts: Split Bills & Settle** (Google Play) and **Kwitsy**. All three are high risk because they are in our category. The class 9 mark **KWIT** and its `kwit.app` are medium risk. Nothing has been publicly released yet, so this is the cheapest moment to change the name. ADR-0022's reasons for settling the name before launch still apply: the bundle ID cannot change after publishing, and the domain is baked into group links (ADR-0009).

Rimbli is a pure coinage. It is pronounced the same in English and Polish ("RIM-blee") and means nothing in EN, PL, DE, NO or SV. It contains an "i", so the logo's tilted block can replace the i-dot (#122). `rimbli.app`, `.com`, `.pl`, `.eu` and `.io` were all unregistered on the decision date.

Identifiers derived from the name:

| What | Value |
|---|---|
| Display name | Rimbli |
| Web and group links | `rimbli.app` (same layout as [ADR-0024](./0024-website-and-group-links-on-the-main-domain.md)) |
| API | `api.rimbli.app` |
| iOS bundle ID / Android package | `app.rimbli` |
| URL scheme | `rimbli://` |

## Considered Options

The search ran in three rounds on branch `brand/kwitz-logo` (`brand/legal/name-candidates.md`), followed by deep screens of Rondli, Lindy and Rimbli. All three came out medium to high risk.

- **Keep Kwitz**: rejected. It would sit next to three expense-splitting apps that sound the same, in the same store category.
- **Polish-leaning names** (round 1, e.g. Grono, Rovni, Mosti, Remiz): rejected. The ones that screened green all read as Polish, which fails the global-market goal from ADR-0022.
- **English and Nordic dictionary words** (round 2, e.g. Lindy, Kilter, Dugnad): rejected. Nothing screened green, and almost every `.app` and `.com` was taken. Lindy also loses `.app` and `.com`, faces Lindy Elektronik in class 9, and in Polish is the genitive of "Linda".
- **Rondli** (round 3): rejected. An identical Rondli software brand owns `.com`, and in Polish "rondli" means "of saucepans".

## Consequences

- The screening is not a clearance. The USPTO direct search found no RIMBLI, RIMBLY, RIMBLE, RIMBI or RIMBL records; the nearest marks (WHIMBLI, YIMBLY, SIMBLI) are one sound away and cover unrelated goods. The owner's TMview search for RIMBI found no filing by SECRETARAI SAS, maker of the one-letter-off app "Rimbi – Secret Santa" (launched 2026-11-12). Other RIMBI marks are in unrelated classes, and the nearest mark in our classes, Rimbin (DE; classes 9, 28, 42; playground equipment), is low risk. Rimbi could still file, though, and has prior use in France.
- A TMview search for RIMBLI itself and attorney clearance (Nice classes 9 and 42, possibly 36) are still open. They gate the public rename: until they pass, only the domains are registered.
- `app.kwitz` already exists in App Store Connect with TestFlight build `0.1.0 (2)`, which was never publicly released. A bundle ID cannot change on an existing store record, so `app.rimbli` gets a new App Store Connect record and the Kwitz record is retired. The same goes for Google Play if `app.kwitz` was created there.
- What `kwitz.app` does afterwards (a redirect to `rimbli.app` while old links are in use, then lapse or keep) and whether the `kwitz://` scheme must keep working (probably not, since nothing was released publicly) are decided in #124.
- The wordmark, lockups and exports are rebuilt for Rimbli (#122). The symbol and colours stay.
- Everything else in ADR-0022 carries over unchanged: `split-pay` stays the repo and internal working name, on-device storage keys keep their `split-pay` / `splitpay` prefix, and staging keeps its own domain.
- Renaming the code, config, copy, stores and docs is tracked in #124. Until that is done, the codebase and other docs still say Kwitz and `kwitz.app`.
