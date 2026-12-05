# Rondli deep name screen

Name-screen part of `references/legal.md` (logo-design skill), in the same structure as `screen.md` (the Kwitz screen). **Not legal advice.** This is an agent's desk screen of public sources. It records what was found. It does not clear the name: a trademark attorney does that.

## Overall risk rating: **MEDIUM** (upper end)

**Verdict.** No registered RONDLI mark turned up in any source the agent could reach. The official registers were not searched directly, because they block automated access. The name is not free in use, though. **"Rondli" is already a live software product**: a free web app (installable PWA) for organising and looping YouTube videos, launched around October 2026 by Elarqo, a small Dutch web studio. That studio also holds `rondli.com`, registered 2026-10-02. The goods differ (video library, not expense splitting), but the mark is identical and the goods are software. If Elarqo files RONDLI in class 9 or 42, the two marks would clash directly. Closer to our own goods, the "rond-/round" idea is crowded in the money-among-friends niche:
- **Rondy** (ES): rotating group savings rounds. One letter away from Rondli, and the same "round of contributions" idea.
- **Roonda**: a shared-expenses and bill-splitting app in the Finance category.
- **Rondas: la cuenta del bar** (ES): a bar-round tab splitter launched 2026-09-20.

None of these three is shown to be registered. Under EU and PL law, unregistered use gives limited rights (Benelux and Spain give almost none), so the main risks are two: a later filing by one of these owners, and a name that is weak in search and in the stores (`rondli.com` and the Google results already belong to the YouTube tool). Rondli is worth taking to an attorney, but it is not a quiet name. The attorney should start with a BOIP/EUIPO/OEPM search for RONDLI and RONDY, and should judge whether coexisting with Elarqo's Rondli is acceptable.

---

- **Date of all searches:** 2026-12-05.
- **Subject:** the word mark `Rondli` (pronounced RON-dlee; the idea is a "round" of drinks, or paying in turn, round-robin style), with the phonetic and visual variants Rondly, Rondlee, Rondle, Rondel, Rondo, Roundly, Rondi, Rondla, Rond, plus Rondy, Roonda, Rondas, Ronda and Rowndd, which came up during the search.
- **Goods and services:** a free mobile app (iOS, Android) and web group preview for splitting shared expenses between friends. It does not move money (`brand/brief.md`).
- **Nice classes screened:** **9** (downloadable software), **42** (SaaS / web software), **36** (financial services, the nearest service class; may prove unnecessary because the app moves no money).
- **Jurisdictions:** EU (EUIPO), Poland (UPRP), US (USPTO), international (WIPO), plus the UK (Companies House, UK TMJ) and NL (because of the Rondli owner).
- **No personal data** was used in any query. Nothing was uploaded.

## Method and reachability

Every official register was tried once, without JavaScript, and was blocked. The agent did not try again or work around any CAPTCHA.

| Source | What happened (2026-12-05) |
|---|---|
| TMview (EUIPO + UPRP + national offices) | The results URL returns an empty JS shell. One POST to the internal JSON endpoint `tmview/api/search/results` returned "Request Rejected" (WAF). |
| EUIPO eSearch plus | Connection timed out (JS application). |
| WIPO Global Brand Database | Altcha CAPTCHA. |
| USPTO Trademark Search | Returns only the "Trademark search" shell without JavaScript. |
| UPRP e-Wyszukiwarka | Incapsula bot challenge. |
| Justia, markinton.com, trademarkdir, UK IPO TMJ pages, CB Insights | HTTP 403 or DNS failure on direct fetch, so these were used only through search-engine snippets. |
| OpenCorporates, rejestr.io, aleo.com (KRS mirrors) | HTTP 403. |
| iTunes Search API | Worked for 28 of the 44 planned queries, then returned HTTP 403 (rate limit). The remaining four terms were covered by web search restricted to apps.apple.com and play.google.com. |

So the registers were covered **only indirectly**, through web searches whose indexed results include USPTO mirror pages (Justia, Markinton, Trademarkdir, Trademark Elite), UK IPO Trade Mark Journal pages and EUIPO mirror pages. This finds many registered marks but is **not a register search**. Each register search is listed as a manual step below.

## Sources and queries

| # | Source | Queries (all 2026-12-05) | Status |
|---|---|---|---|
| 1 | Apple App Store: iTunes Search API, `entity=software`, countries us, gb, pl, de | `rondli`, `rondly`, `rondlee`, `rondle`, `rondel`, `rondo`, `rondla`, `rond` (us only), `roundly` (de only), `rowndd` (pl, de) | Checked. The API matches loosely, so it returned 0–25 results per query (mostly Ronda/Rondo/Ronde). No app named Rondli in any of the four storefronts. Rate-limited after 28 calls. |
| 1b | Lookups: iTunes `lookup?id=` for 5 hits; App Store pages for Rondy and Roonda | ids 6812367066, 6818456295, 6836356740, 6815559943, 6753085874, 6788341129, 6761076284 | Checked |
| 1c | App Store and Google Play via web search (domain-restricted) | `Rondi app`, `Roundly app`, `Rond app expenses OR split OR money` | Checked (stands in for the rate-limited API calls for rondi, roundly, rond, rowndd) |
| 2 | Google Play web search page (`/store/search?q=…&c=apps`, gl=us) plus detail pages | `rondli`, `rondly`, `rondle`, `rondi`, `rondla`, `rondo split`, `rondas`; details for co.rondoapp.android, com.playrondo.app, com.mobyra.rondo, com.authenticcore.rondo, com.clavedemi.rondas, com.basilbase.rondel, app.roonda, app.rondy | Checked. For `rondli`, Play returned only cookware/saucepan apps (it read the word as Polish "rondli" = saucepans). No exact or near-exact Rondli app. |
| 3 | Web search | `"Rondli"` (extended), `"Rondli" trademark OR app OR company`, `"Rondly" app OR trademark`, `"Roundly" app split bills OR payments OR fintech`, `"Rowndd" bill split app design`, `"Rondas" "la cuenta del bar" …`, `"Rondo" fintech OR payments OR "split bill" … Europe`, `Rondu app México tandas OR fintech`, `"Elarqo" Rondli maker company` | Checked |
| 4 | Trademark mirrors via web search (USPTO / UK TMJ / EUIPO mirrors) | `RONDO trademark class 36 … OR class 9 …`, `"RONDEL" OR "RONDLE" OR "RONDI" trademark class 9 OR 36 OR 42`, `"ROUNDLY" trademark OR app OR company`, `rondli.app OR "rondli.io" OR "Rondli" EUIPO OR TMview OR WIPO`, `"RR RONDU" trademark 97670933` | Checked (indirectly) |
| 5 | rondli.com itself (curl): `/`, `/en/about/`, `/en/privacy/`, `/en/press/`, `/manifest.webmanifest`; elarqo.nl | — | Checked |
| 6 | UK Companies House search page | `rondli`, `rondly` | Checked: "No results found" for both. Web search found only other names (Rondelle Ltd, Rondes Ltd, Ronly Ltd and so on). |
| 7 | Polish KRS / CEIDG | web search `"Rondli" KRS OR CEIDG OR NIP OR "sp. z o.o."`, `"Rondli" OR "Rondly" OR "Rondle" Polska spółka OR firma OR aplikacja`; rejestr.io and aleo.com direct (403) | Indirect only: no Rondli entity found; only Rondo sp. z o.o. companies (apparel, real estate) and Rondi Group (furniture). CEIDG not queried directly. |
| 8 | OpenCorporates | direct (403); web search `"Rondli" opencorporates OR "company" OR "GmbH" OR "B.V." OR "Ltd"` | Indirect only: no Rondli entity found |
| 9 | Domains: RDAP (Google Registry for .app/.dev, Verisign for .com, Identity Digital for .io, .co registry), whois (NASK .pl, EURid .eu, DENIC .de) | see the domain table | Checked. Endpoints were validated with known-registered controls (kwitz.app, notion.io, google.co → 200). |
| 10 | Linguistics: Urban Dictionary public API (`api.urbandictionary.com/v0/define`), dictionary web searches | `rondli`, `rondly`, `rondle`, `rondo`, `rondel`; `rondel definition English rondle Swedish … rondell` | Checked |

## Hit table

Similarity is the agent's rating of the **name**, taking into account how close the goods are. It is not a legal finding.

| Name | Owner | Goods / category | Jurisdiction / class (if known) | Similarity | URL |
|---|---|---|---|---|---|
| **Rondli** (web app, PWA; "Your channels. On repeat.") | Elarqo, a small NL web studio ("Rondli is made by Elarqo"; elarqo.nl lists it as "eigen webapp"). Domain rondli.com registered 2026-10-02 (Realtime Register B.V.); privacy page dated 2026-10-07. | Software: organising, queueing and looping YouTube videos; installable web app on "Web · Android · iOS · Windows · macOS · Linux" (per its press kit; no store listing found). 8 UI languages, including DE and NL. | NL / worldwide web use. **No registration found** (BOIP/EUIPO not searched). Functionally class 9/42 goods. | **Identical** mark; goods are different software (low overlap of purpose, but same class). | [rondli.com](https://rondli.com/), [about](https://rondli.com/en/about/), [press kit](https://rondli.com/en/press/), [elarqo.nl](https://www.elarqo.nl/), listings: [bestaitoolsfinder](https://bestaitoolsfinder.com/products/rondli), [tablif](https://tablif.com/town/f12c2e67-0aae-4532-b117-148ebb3d644a) |
| **Rondy** | Javier Torres Rubio (iOS); developer "Rondy" (Play); site rondy.es | Group savings "by turns" (tanda/ROSCA): contributions, whose turn it is to collect, who has paid. Does not hold money. Productivity (iOS). Spanish-first; EN/FR. | ES / worldwide stores. No registration found. Classes 9 (and 36 if filed). | **High.** One letter away (RON-dee / RON-dlee), the same "round" idea, and adjacent goods (money between friends and family). | [App Store](https://apps.apple.com/il/app/rondy/id6788341129), [Google Play](https://play.google.com/store/apps/details?id=app.rondy) |
| **Roonda – Shared Expenses** | Julio Cesar de la Lima Lopez; site roonda.app | Shared expenses and bill splitting for couples, roommates and groups; "who owes whom, settle balances". Finance (iOS). Version 1.0.0 on 22 May (year not shown); Play updated 2026-09-03. EN/PT/ES. | Worldwide stores. No registration found. | **Medium.** Same goods. Different vowel and ending (ROON-da), but the same "round" root and the first three letters R-o-n. | [App Store](https://apps.apple.com/uy/app/roonda/id6761076284), [Google Play](https://play.google.com/store/apps/details?id=app.roonda) |
| **Rondas: la cuenta del bar** | Ismael Vallejo Ruiz | Tallies who drinks what in each bar round and splits the bill ("perfecta para dividir gastos entre amigos"). Food & Drink. Released 2026-09-20. ES only. | ES / stores (iOS, Play `com.clavedemi.rondas`). No registration found. | **Medium.** Same goods and the same concept (a round of drinks) as Rondli's main idea. Name shares "Rond-". | [App Store](https://apps.apple.com/gb/app/rondas-la-cuenta-del-bar/id6812367066), [Google Play](https://play.google.com/store/apps/details?id=com.clavedemi.rondas) |
| **Rondly: Golf Scores** | Darius Enache | Golf / mini-golf scorecard (Sports), released 2026-11-19. Probably the registrant of `rondly.app` (registered 2026-11-04, GoDaddy); not confirmed. | Worldwide App Store. No registration found. | **High (name)** / low (goods). Rondly is a homophone of Rondli in English. The goods are unrelated, but it takes the obvious spelling variant. | [App Store](https://apps.apple.com/us/app/rondly-golf-scores/id6836356740) |
| **Ronda: Subscription Tracker** ("Ronda: Abo-Verwaltung") | Ecommerce Business Intelligence, S.L. (ES) | Subscriptions and bills tracker. Finance. Released 2026-10-05. | ES / stores. No registration found. | **Low–medium.** Finance app; RON-da vs RON-dlee. | [App Store (DE)](https://apps.apple.com/de/app/ronda-abo-verwaltung/id6818456295) |
| **RR RONDU** | Rondu, S.A.P.I. de C.V. (Mexico City) | Not seen (classes per mirror) | US Reg. 7343099 (serial 97670933), **classes 9 and 36**, registered 2024-04-02, live per mirror (last updated 2026-01-05) | **Low–medium.** Registered in our classes. Different word (RONDU, with RR prefix). Goods not confirmed. | [markinton](https://markinton.com/trademark/rr-rondu-97670933) (snippet only) |
| **RONDI** | Sole Walk, Inc. (Santa Monica, CA) | Social networking / dating software and services | US serial 99856814, classes 9, 42, 45, filed 2026-06-01, pending | **Medium (name)** / low (goods). One letter dropped (Rondi / Rondli). Pending in classes 9 and 42. | [markinton](https://markinton.com/trademark/rondi-99856814) (snippet only) |
| **RONDO** | Play Rondo LLC | Soccer pickup games / field booking app | US serial 99846555, classes 9, 42, live (filed May 2026); app on Google Play | **Low–medium.** Different word, unrelated goods, classes 9/42. | [markinton](https://markinton.com/trademark/rondo-99846555), [Google Play](https://play.google.com/store/apps/details?id=com.playrondo.app) |
| **RONDO** | not confirmed | Carbon-credit brokerage, energy trading (many classes, including 9 and 36) | US serial 97229209, status unclear (mirrors disagree) | **Low.** Different word, unrelated goods. | [trademarkelite](https://www.trademarkelite.com/trademark/trademark-detail/97229209/RONDO), [trademarkdir](https://trademarkdir.com/trademark/rondo-97229209) |
| RONDO (various), RONDORO (IR, AT), IOON Rondo (EUTM 018787716, 7 Anna Group sp. z o.o.), RONDAL (US, Rondal B.V.) | various | various, not in our goods as far as seen | EU / IR / US | **Low.** "Rondo" is a common dictionary word (music, a roundabout in PL) used by many owners, which also makes "rond-" a weak shared element. | e.g. [IOON Rondo](https://www.trademarkelite.com/europe/trademark/trademark-detail/018787716/IOON-Rondo), [RONDAL](https://www.trademarkelite.com/trademark/trademark-detail/79410954/RONDAL) |
| RONDLE | Apollo Topco | Housewares | US serial 97427528 / reg. 7265933, class 21 | **Low.** Close spelling, unrelated class. | [markinton](https://markinton.com/trademark/rondle-97427528) |
| RONDEL | — | Jewellery, watches | US reg. 6020776, class 14 | **Low.** Unrelated class. | [Justia](https://trademark.justia.com/884/31/rondel-88431110.html) |
| RONDIVOO | Rondivoo LLC | Social networking / events app | US serial 97650574, filed 2022 | **Low.** Different word. | [Justia](https://trademark.justia.com/976/50/rondivoo-97650574.html) |
| Roundly – Interval Timer; RoundlyX | Christoph Drechsler; RoundlyX (crypto round-ups) | Workout timer; crypto DCA / round-ups | Stores | **Low–medium** for RoundlyX (finance-adjacent), low for the timer. A different word in writing (Round-), though "Roundly" sounds near "Rondli". | [App Store](https://apps.apple.com/us/app/roundly-interval-timer/id6760546357), [Google Play](https://play.google.com/store/apps/details?id=com.roundlyxmobile) |
| Rowndd | Robbie Broome (designer portfolio) | Bill-split app **concept**, not shipped | Contra | **Low.** Not in use; different spelling (ROWND). | [Contra](https://contra.com/p/bkN2gkbM-rowndd-or-app-design) |
| RoundSplit, SplitRound, Round (group payments, Product Hunt) | various | Bill / expense splitting | Stores | **Low** for the name, but they show that "round" is a common descriptive term in this category. | [RoundSplit](https://apps.apple.com/app/roundsplit/id6759345170), [SplitRound](https://apps.apple.com/app/id6823677195), [Round](https://www.producthunt.com/posts/round-4) |
| Rond (travel tracker), ROND: Walk the World, Ronde (artists), Ronda (social, travel), Rondo (football community, Rondo Ltd), many Ronda card games | various | Unrelated | Stores | **Low.** | e.g. [Rond](https://apps.apple.com/us/app/rond-travel-tracker-journal/id1669903815) |
| Companies: Rondo sp. z o.o. (PL, several), Rondi Group sp. z o.o. (PL, furniture), Rondo GmbH (DE), Rondio GmbH (CH), Rondelle Ltd (UK) | — | Unrelated trades | PL / DE / CH / UK | **Low.** No company named Rondli or Rondly was found in any register or mirror. | [Rondi Group](https://www.emis.cn/php/company-profile/PL/Rondi_Group_Sp_z_oo_en_14556582.html), [Companies House](https://find-and-update.company-information.service.gov.uk/company/15753134) |

## Domain table (RDAP / whois, 2026-12-05)

| Domain | Status | Detail |
|---|---|---|
| rondli.app | **Unregistered** | Google Registry RDAP 404 |
| rondli.com | **Taken, in active use** | Registered 2026-10-02, expires 2027-10-02, Realtime Register B.V.; serves the Elarqo Rondli YouTube web app |
| rondli.io | Unregistered | Identity Digital RDAP 404 |
| rondli.pl | Unregistered | NASK: "No information available" |
| rondli.de | Unregistered | DENIC: free |
| rondli.eu | Unregistered | EURid: AVAILABLE |
| rondli.co | Unregistered | .co RDAP 404 |
| rondli.dev | Unregistered | Google Registry RDAP 404 |
| getrondli.app / getrondli.com / getrondli.io / getrondli.pl | Unregistered | RDAP 404 / NASK no information |
| rondliapp.com / rondli-app.com / rondliapp.app | Unregistered | RDAP 404 |
| rondly.app | Taken | Registered 2026-11-04 (GoDaddy), probably the Rondly golf app (unconfirmed) |
| rondly.com | Taken | Registered 2016-12-09 (GoDaddy), expires 2026-12-09 (four days after this screen; it may lapse) |
| rondly.pl | Unregistered | NASK: no information |

"Unregistered" means the registry had no record at the time of the query. It does not mean the domain is reserved for us.

## Linguistic notes

- **English.** Read naturally as RON-dlee (US: RAHN-dlee), two syllables, the stress on the first. It sounds like *fondly* and *roundly*, both neutral to positive. The link to "round" is clear once explained, but not obvious at first sight. Rare misreading: "rond-LYE". No dictionary or slang meaning for "rondli". Archaic *rondle* means a rondeau, a round disc or a ladder rung.
- **Polish (important).** **"rondli" is a real Polish word form**: the genitive plural of *rondel* (saucepan), as in "zestaw 3 rondli" (a set of 3 saucepans; see [Le Creuset PL](https://www.lecreuset.pl/pl_PL/p/3-ply-zestaw-3-szt.-rondli-stal-nierdzewna/SS962090.html)). Polish users will recognise it at once as "of saucepans". It is not offensive; it is domestic and a little comic, and it does not fit "money among friends". Google Play already reads the query that way and returns cookware apps. *Rondo* (roundabout) is also common in PL. Pronunciation: Polish speakers say [ˈrɔn.dli], which matches the English reading (two syllables, first-syllable stress, "dl" cluster natural in PL). So the EN and PL pronunciations agree, but the PL **meaning** is "saucepans", not "round". Being a real word may also slightly reduce distinctiveness in PL for class 21 goods (cookware), but not for software.
- **German.** *rund* = round; *Rondell* = roundabout or circular flower bed. The ending **-li** is the Swiss German diminutive (Müesli, Rüebli), so "Rondli" reads to Swiss and many German speakers as "little round one", which is friendly. No negative meaning found.
- **Norwegian / Swedish.** *rondell* = roundabout (SV), round disc or round tower (NO, [ordbokene.no](https://ordbokene.no/eng/bm/48858)); *rund* = round. No negative meaning found.
- **Spanish (not requested, relevant).** *ronda* = a round (of drinks). This explains why the niche is crowded (Rondas, Ronda, Rondy) and makes a conceptual-similarity argument against Rondli in the EU stronger.
- **Slang (Urban Dictionary API).** No entry for "rondli" or "rondly". Matches on nearby spellings: "fondle the rondle" (vulgar, under *rondle*) and *rondo* (a coined alternative to a slur, Natalie Dee). Neither affects "Rondli" directly, but they are a reason to avoid the spellings Rondle or Rondo.
- **Other.** Rondli is also an Indonesian surname (an academic at Universitas Muria Kudus), so some search noise.

## IP position

Stated per `references/legal.md`:

- **Screen result (2026-12-05):** not "no close hits". Hits:
  - **Identical (use, different software):** Rondli by Elarqo (NL), a YouTube library web app, with rondli.com. Registration not checked (BOIP/EUIPO).
  - **High:** Rondy (group savings rounds, ES); Rondly (golf scores; the name is a homophone, the goods are unrelated).
  - **Medium:** Roonda (shared expenses), Rondas (bar-round bill splitting, ES), RONDI (US pending, 9/42/45, dating).
  - **Low–medium:** RR RONDU (US reg., 9/36), RONDO (Play Rondo, US 9/42), Ronda subscription tracker (Finance), RoundlyX.
  - Everything else found is low.
- The registers (EUIPO, UPRP, USPTO, WIPO, BOIP, OEPM) were **not searched directly**, so this screen cannot rule out unindexed registered marks. The agent does not call the name clear, available or safe; that verdict belongs to an attorney.
- **Distinctiveness.** "Rondli" is a coined word for software, which helps. However, its "rond-/round" root is weak in this category (RoundSplit, SplitRound, Round, Rondas, Roonda, Rondy), so the protectable part is mainly the "-dli" ending. In PL the word means "of saucepans", which is arbitrary for software and so does not hurt registrability in classes 9/36/42.
- **Trademark is the protection that matters.** Copyright does not protect a name. Registration in 9/42 (and 36 if needed) in the EU and PL is what would secure it. Because a third party already uses the identical name as a software brand, filing early matters if the owner goes ahead.

**Recommendations (per `legal.md`):**
- **Attorney:** run full clearance for RONDLI (word) in classes 9, 42, 36 across EU, PL, US, WIPO and **Benelux** (BOIP: the Elarqo owner is Dutch). Assess in particular Elarqo's Rondli (identical, unregistered as far as seen) and Rondy (ES).
- **Designer pass:** when a logo exists, a human designer refines it, and it gets its own figurative screen.

## What was NOT checked

- **Official registers** (TMview, EUIPO eSearch, WIPO GBD, USPTO, UPRP): blocked by JS, CAPTCHA or WAF (details under Method). Covered only through indexed mirrors.
- **BOIP (Benelux) and OEPM (Spain)**: not attempted. They are relevant because of Elarqo (NL) and Rondy / Rondas / Ronda (ES).
- **iTunes Search API** for rondi, roundly (us/gb/pl), rond (gb/pl/de), rowndd (us/gb): rate-limited (HTTP 403). Replaced by domain-restricted web search, which is less complete. No other storefronts (FR, ES, NL) were queried.
- **Google Play** was checked only through the US web search page (gl=us). Store search ranking differs by country.
- **CEIDG** (Polish sole traders) and **KRS** directly: not queried (JS / 403 mirrors); covered only by web search.
- **OpenCorporates** directly: 403. **KvK** (NL) for Elarqo's legal form: not checked.
- **Whether Elarqo has filed RONDLI** anywhere: unknown.
- **The status of RR RONDU, RONDI and RONDO (97229209)**: taken from mirror snippets; TSDR not opened. The goods of RR RONDU were not seen.
- **Figurative / logo search**: no Rondli logo exists yet.
- **Phonetic register search** (TMview "phonetic" mode) for RONDLY/RONDLEE: needs the live tool.

## Manual steps for the owner / attorney

- **M1. TMview** (covers EUIPO, UPRP, OEPM, BOIP and others): word search for `RONDLI`, then `ROND*` and `RONDL*` in classes 9, 36, 42, using similar/phonetic mode. Look especially for RONDLI (Elarqo), RONDY, ROONDA, RONDAS, RONDLY, RONDI.
- **M2. BOIP** ([boip.int](https://www.boip.int/en/trademarks-register)): search `RONDLI` and the owner name `Elarqo`.
- **M3. USPTO Trademark Search**: `RONDLI`, `RONDLY`, `RONDI`, `RONDY`, `ROONDA`; open TSDR for 99856814 (RONDI), 97670933 / 7343099 (RR RONDU: what goods?) and 99846555 (RONDO).
- **M4. WIPO Global Brand Database** (needs a CAPTCHA): `RONDLI` and its similar names, classes 9/36/42, all designations.
- **M5. Polish registers**: UPRP e-Wyszukiwarka for `RONDLI`; KRS and CEIDG name search for `Rondli`.
- **M6. App stores on a real device**: search "Rondli", "Rondly", "Rondy", "Roonda", "Rondas" in the PL, GB, US, DE, ES and NL storefronts, on both iOS and Android.
- **M7. Elarqo decision**: look at rondli.com and decide whether coexisting with an identically named software product (and its hold on the .com and on Google results) is acceptable. Options include an attorney-led coexistence approach, or choosing another name. Do not contact them before the attorney advises.
- **M8. Polish user check**: ask 3–5 Polish speakers what "Rondli" makes them think of. Expect "rondle" (saucepans); decide whether that is acceptable for the brand.
- **M9. Domains**: if Rondli goes forward, register `rondli.app` (and `rondli.pl`, `rondli.eu`, `getrondli.com`) promptly; all were free on 2026-12-05, and someone registered `rondly.app` only a month ago.
- **M10. Attorney**: take this file to a trademark attorney before any public use, store release or filing.

## Sources (fetched or cited, 2026-12-05)

- rondli.com: [home](https://rondli.com/), [about](https://rondli.com/en/about/), [privacy](https://rondli.com/en/privacy/), [press](https://rondli.com/en/press/); [elarqo.nl](https://www.elarqo.nl/)
- App Store: [Rondy](https://apps.apple.com/il/app/rondy/id6788341129), [Roonda](https://apps.apple.com/uy/app/roonda/id6761076284), [Rondas](https://apps.apple.com/gb/app/rondas-la-cuenta-del-bar/id6812367066), [Rondly](https://apps.apple.com/us/app/rondly-golf-scores/id6836356740), [Ronda subscriptions](https://apps.apple.com/de/app/ronda-abo-verwaltung/id6818456295), [Roundly](https://apps.apple.com/us/app/roundly-interval-timer/id6760546357)
- Google Play: [Rondy](https://play.google.com/store/apps/details?id=app.rondy), [Roonda](https://play.google.com/store/apps/details?id=app.roonda), [Rondas](https://play.google.com/store/apps/details?id=com.clavedemi.rondas), [Rondo (Play Rondo)](https://play.google.com/store/apps/details?id=com.playrondo.app), [RoundlyX](https://play.google.com/store/apps/details?id=com.roundlyxmobile)
- Trademark mirrors (via search snippets): [RR RONDU](https://markinton.com/trademark/rr-rondu-97670933), [RONDI](https://markinton.com/trademark/rondi-99856814), [RONDO 99846555](https://markinton.com/trademark/rondo-99846555), [RONDO 97229209](https://www.trademarkelite.com/trademark/trademark-detail/97229209/RONDO), [RONDLE](https://markinton.com/trademark/rondle-97427528), [RONDEL](https://trademark.justia.com/884/31/rondel-88431110.html), [RONDIVOO](https://trademark.justia.com/976/50/rondivoo-97650574.html), [IOON Rondo](https://www.trademarkelite.com/europe/trademark/trademark-detail/018787716/IOON-Rondo)
- [Rowndd concept (Contra)](https://contra.com/p/bkN2gkbM-rowndd-or-app-design)
- Linguistics: [Le Creuset PL "rondli"](https://www.lecreuset.pl/pl_PL/p/3-ply-zestaw-3-szt.-rondli-stal-nierdzewna/SS962090.html), [ordbokene.no rondell](https://ordbokene.no/eng/bm/48858), [Wiktionary rondell](https://en.wiktionary.com/wiki/rondell), [Merriam-Webster rondel](https://www.merriam-webster.com/dictionary/rondel), Urban Dictionary API
- Registries: Google Registry RDAP, Verisign RDAP, Identity Digital RDAP, .co RDAP, NASK whois, EURid whois, DENIC whois
- Context: `brand/brief.md`, `brand/legal/name-longlist-3.md`, `brand/legal/screen.md`
