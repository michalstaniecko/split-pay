# Quick screen F: Felles, Varde, Dugnad, Greit (Nordic-sounding names)

Fast filter, not clearance. Date checked for every item: **2026-12-05**.

How each check was done:

1. **Domains:** `dig NS`, `whois` (`.com`) and the Google Registry RDAP endpoint (`.app`; `whois` for `.app` did not resolve). Then an HTTP fetch to tell a live product from a parked page.
2. **Apple App Store:** iTunes Search API, `entity=software`, `limit=25`, `country=us`, `pl` and `no`. Titles and sellers filtered to those containing the name; key apps opened through the lookup API to read their descriptions.
3. **Google Play and the web:** a direct Google Play search page fetch (`gl=no`) plus web searches for "<name> app", split expenses, fintech and payments, and Norwegian-language queries.
4. **Trademarks:** indexed USPTO mirrors (Justia, Markinton, Trademarkdir) through web search. **Patentstyret, TMview, EUIPO, UPRP and WIPO were not checked directly** (JavaScript apps or CAPTCHA; same limits as `screen.md`, Method). A miss here does not mean a name is clear.
5. **Meaning:** EN, PL, DE, NO/SV/DA, building on `name-longlist-2.md`, plus registrability in Norway.

Ratings use the brief's scale. GREEN: no same-category conflict, and `.app` is free or cheap. AMBER: conflicts in adjacent goods, or the domain is taken but workable. RED: a same-category conflict, a strong mark, or a bad meaning.

All four are ordinary Norwegian words. In Norway, a plain dictionary word that describes or praises the service (*felles* "shared", *dugnad* "everyone pitches in", *greit* "fine/OK") is likely to be refused or to get only weak protection as a word mark for expense-sharing services. This matters if Norway is a target market. It matters much less in the EU-wide (EUIPO) or Polish (UPRP) assessment, where the word is foreign, but EUIPO also judges descriptiveness for Scandinavian-speaking consumers.

## Summary

| Name | Rating | .app | .com | Biggest conflict |
|---|---|---|---|---|
| Felles | **RED** (weak, new conflict) | Registered, now in **redemption / pending delete** (may drop soon); `getfelles.app` free | For sale, premium broker | **FellesApp** (fellesapp.com, live since 2026-09): a shared-expense app for housemates, "who owes whom". Same category |
| Varde | **RED** | Taken, live: "Varde — see the weather along your route" | Taken, live: Värde Partners (credit/investment firm) | App Store "Varde – Group Trip Planner" with **who-owes-who budgets**, plus Värde Partners' VARDE/VÄRDE marks in class 36 (US) |
| Dugnad | **AMBER** | Taken, parked (registered 2025-09-24, no site); `getdugnad.app` and `dugnadapp.com` free | Taken (Norwegian registrant since 2003, no response) | Crowded in Norway for group fundraising apps (Bambusa "digital dugnad" in Finance, Dugano AS, Haugendugnad). No expense splitter found |
| Greit | **AMBER** | Taken, live: **Greit**, a Norwegian family-organiser app (App Store NO) | Taken (CSC corporate registrar, no response) | Exact-name Norwegian app "Greit" (family tasks/calendar, Productivity), which also holds `getgreit.app`/`.com`. Adjacent, not finance |

---

## Felles: RED (new, small conflict)

**Domains**
- `felles.app`: registered 2025-10-15 (Namecheap). RDAP status **"redemption period, pending delete"**: the owner let it lapse. If it is not redeemed, it drops back to the public in roughly 5–35 days. Worth a backorder.
- `felles.com`: registered 2014 (Sea Wasp; Fabulous NS). For sale: "FELLES.COM | Strategic-Grade domain names for established businesses and funded startups". Price not shown.
- Variants: `getfelles.app` is **free** (RDAP 404). `fellesapp.com` is **taken and live** (see conflict below).

**Conflict found (web)**
- [**FellesApp**](https://fellesapp.com) (domain registered 2026-09-19, Cloudflare): Turkish/English site, "for your housemates: rent, bills, groceries — who paid what, in one place … who owes whom at a glance". This is an **expense-splitting app**, the same category, built on the same Norwegian word. It looks new and small: not found in the App Store searches below, and no trademark found. But it is a direct same-category use.

**App Store (US/PL/NO):** no expense or finance app named Felles.
- [Felleskatalogen Helsepersonell](https://apps.apple.com/us/app/felleskatalogen-helsepersonell/id1069324644) (Medical, Norwegian drug catalogue).
- [BFO](https://apps.apple.com/no/app/bfo/id6448839837) (Befalets Fellesorganisasjon, a union; NO only).

**Google Play:** the search for "felles" (gl=no) showed no Felles app. Web: no Felles payments or fintech company found. Many Norwegian brands *contain* the word (Felleskjøpet, an agricultural co-op; Felleskatalogen), which is a sign it is generic in Norway.

**Trademarks (indexed mirrors):** no FELLES mark found. Near hits: FELES (Feles Inc., US 88413155, classes 1/9/16/25/41/42, **dead**) ([markinton](https://markinton.com/trademark/feles-88413155)); FELS (French owner, class 9/35) ([trademarkdir](https://trademarkdir.com/owner/fels)). Patentstyret not checked directly.

**Meaning**
- NO *felles* = common, shared, joint (*felles utgifter* = shared expenses). DA *fælles* = the same. SV: not a word.
- EN: reads "fells" or hears as "fellas". PL: reads *FEL-les*; *feles* is mild slang for a sly rascal. DE: *Felle* = pelts.
- Registrability in NO: *felles* for an expense-sharing app is **descriptive** ("shared"), so a Norwegian word mark is likely refused or weak.

**Verdict:** a nice meaning, and `.app` may drop soon, but a live "FellesApp" already splits housemates' expenses, and the word is descriptive in Norway. Drop, or keep only as a fallback if FellesApp turns out to be abandoned.

## Varde: RED

**Domains**
- `varde.app`: registered 2025-08-11 (hyp.net NS). **Live:** "Varde — see the weather along your route" (matches the App Store weather app below).
- `varde.com`: registered 1996 (GoDaddy). **Live:** Värde Partners, "Leading Global Credit & Investment Firm".
- Variants: `getvarde.app` free (RDAP 404). `getvarde.com` and `vardeapp.com` are both registered on the same Cloudflare account (no response), probably the trip-planner below.

**App Store (US/PL/NO)**
- [**Varde – Group Trip Planner**](https://apps.apple.com/us/app/varde-group-trip-planner/id6766908254) (Travel, AZURE SUPPLY, LLC, released 2026-05). Its description includes "A budget that keeps friends friends" and "**Log what you paid and Varde works out who owes who**". Group cost splitting is a core feature: **same category**.
- [Varde: Trip & Weather Planner](https://apps.apple.com/us/app/varde-trip-weather-planner/id6826573761) (Weather).
- [Varde: Calm AI Guide](https://apps.apple.com/us/app/varde-calm-ai-guide/id6790595802) (Education), [Varde HMS](https://apps.apple.com/us/app/varde-hms/id6822171175) (Business), [Varde Beredskap](https://apps.apple.com/no/app/varde-beredskap/id6761619292) (Utilities, NO), [VARDE](https://apps.apple.com/pl/app/varde/id6842136287) (Navigation, Italian mountain-safety app).
- [Varden](https://apps.apple.com/us/app/varden/id978140795) (Polaris Media, Norwegian newspaper), [Giv et praj – Varde Kommune](https://apps.apple.com/us/app/giv-et-praj-varde-kommune/id1456701119) (Danish municipality).

**Google Play:** Varde Kommune, Varden newspaper; nothing in finance.

**Trademarks (indexed mirrors)**
- VARDE, US 90121224 / reg. 6384643, Varde Partners, LP, class 36 (insurance/reinsurance), live ([markinton](https://markinton.com/trademark/varde-90121224)).
- VÄRDE, US 79285572 / reg. 7021033, Varde Partners, L.P., class 36 (wealth management), live, an international registration ([markinton](https://markinton.com/trademark/varde-79285572)), so there is likely an underlying EU/other filing.
- VARDE PARTNERS, US 77540224, investment advisory ([Justia owner](https://trademark.justia.com/owners/varde-partners-l-p-3831406)).
- Patentstyret, TMview, EUIPO not checked directly.

**Meaning**
- NO/DA *varde* = a cairn; Varde is also a Danish town. SV *värde* = value (exactly Värde Partners' name). DE *Warte* = watchtower.
- EN: reads "vard" or "VAR-dee". PL: *VAR-de*, neutral.

**Verdict:** a group trip app called Varde already does who-owes-who, and a large finance firm holds VARDE/VÄRDE in class 36. Drop.

## Dugnad: AMBER

**Domains**
- `dugnad.app`: registered 2025-09-24 (Registrar.eu), NS `dns-parking.com` (Hostinger parking), no website. Parked; not listed for sale that we could see.
- `dugnad.com`: registered 2003 (Domeneshop AS, a Norwegian registrar), no HTTP response.
- Variants: `getdugnad.app` free (RDAP 404), `dugnadapp.com` free (whois "No match").

**App Store (US/PL/NO):** no app titled just "Dugnad".
- [Reen Dugnad](https://apps.apple.com/us/app/reen-dugnad/id6762758114) (Sports, sports-club fundraising with points).
- [Haugendugnad](https://apps.apple.com/no/app/haugendugnad/id6803641971) (Utilities, volunteer shifts "from sign-up to payout").
- [Bambusa](https://apps.apple.com/app/id6446125225) (Finance, Bambusa AS): describes itself as a "digital dugnad" for group fundraising sales.

**Google Play:** `com.dugnadapp.dugnad_app` exists but is titled **"Duglig"**; no app titled Dugnad.

**Web:** Norwegian fundraising companies use the word: Dugano AS (2024, "digital dugnad" fundraising platform), Grønn Dugnad AS, Smartdugnad; BetterNow and Vipps both call fundraising a "digital dugnad". All are **group fundraising**, adjacent to group payments, not expense splitting.

**Trademarks:** no DUGNAD mark found in indexed mirrors; near hits are unrelated (DUNAD, DUG, DUGENA). Patentstyret not checked directly.

**Meaning**
- NO: communal voluntary work where everyone pitches in; a national virtue (jokingly "compulsory volunteering"). SV/DA: understood, neutral.
- EN: "DUG-nad", unfamiliar; "nads" is mild UK slang (testicles), unlikely to land. PL: *DUG-nad*, easy, no meaning. DE: none.
- Registrability in NO: for group/fundraising services the word is close to generic. It would likely be refused or weak in Norway, and Norwegian competitors use it freely.

**Verdict:** no same-category conflict and cheap domain variants, but the word is generic in Norway (every fundraising app uses it) and hard for EN speakers. Workable outside Norway only; low distinctiveness.

## Greit: AMBER

**Domains**
- `greit.app`: registered 2026-07-29 (Namecheap). **Live:** "Greit – Fra familiemelding til handling", a Norwegian app that turns family messages (school, Spond, email) into calendar events and tasks. Waitlist / beta.
- `greit.com`: registered 2001 (CSC Corporate Domains, a brand-protection registrar), no HTTP response. Likely held by a corporation, so hard to buy.
- Variants: `getgreit.app` (registered 2026-11-13) and `getgreit.com` both taken on the same Cloudflare account, probably the same Greit app.

**App Store (US/PL/NO)**
- [**Greit**](https://apps.apple.com/no/app/greit/id6794245681) (Productivity, EIGIL INGEBRETSEN, released 2026-08-30, NO store). Family organiser that can be "shared privately with the family". Exact name, adjacent group/family space, not finance.
- [SimpleForms](https://apps.apple.com/us/app/simpleforms/id1594598115) by KOMPANIYA GREIT, OOO (Productivity), a seller name only.

**Google Play:** nothing titled Greit. Web: no Greit fintech or payments company found (a Brazilian split-payments fintech "Greg" is unrelated).

**Trademarks:** no GREIT mark found in indexed mirrors. Patentstyret not checked directly.

**Meaning**
- NO *greit* = fine, OK, all good. SV: not a word (*grät* = cried). DA/DE: none.
- EN: the eye reads "great"; some will say "grite". PL: *GREJT*, easy; reads like a spelling of "great".
- Registrability in NO: a laudatory everyday word ("fine/OK"), likely weak. Outside Norway it reads as a misspelling of "great", which is also a weak, laudatory sign.

**Verdict:** no finance conflict, but an exact-name Norwegian app holds `greit.app` and the `get-` variants, and the word is weak (laudatory) both in NO and as "great". Workable only with a different domain; low priority.
