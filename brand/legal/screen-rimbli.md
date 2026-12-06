> **Superseded.** The app is now named Tabwick; this Rimbli screen is kept as a historical record only and does not cover Tabwick.

# Rimbli similarity screen

Step 7 of the logo-design process (`references/legal.md`), for the new name and the mark. **Not legal advice.** This is an agent's desk screen of public web sources. It documents what was found. It does not clear the name or the mark: a trademark attorney does that.

This file **builds on** [`deep-screen-rimbli.md`](deep-screen-rimbli.md) (the name screen of 2026-12-05, which includes a direct USPTO word-mark run) and on [`screen.md`](screen.md) (the Kwitz screen, whose figurative part covers the same symbol). It does not repeat their query lists. It adds what they lacked: a re-check of the Rimbi question, the App Store queries that were rate-limited, Google Play in the PL and DE storefronts, the figurative mark under the new name, and the Saira wordmark.

- **Date of all new searches:** 2026-12-05. Reused results carry the same date.
- **Subject:**
  - **Word mark** `Rimbli` and its variants (Rimbi, Rimbly, Rimble, Rimbl, Wimbli, Whimbli, Nimbli, Nimbl, Limbli, Brimbli, Yimbly, Simbli and others; full list in `deep-screen-rimbli.md`).
  - **Figurative mark**: the unchanged symbol, a rounded-square frame open at the top with a smaller rounded block tilted −15° dropping in. Violet `#7C3AED`, ink `#1A1033`, lime `#C6F432` on dark.
  - **Wordmark**: "Rimbli" in **Saira** (wght 480), with a square untilted dot on the first i and the tilted block in the accent colour as the dot of the last i (`final/variations/rimbli/notes.md`; masters built by `final/source/rimbli.py`, commit 00a1672, with kerning R-i −4, b-l +2).
- **Goods and services:** a free mobile app (iOS, Android) and web group preview for splitting shared expenses between friends. It does not move money.
- **Nice classes screened:** **9** (downloadable software), **42** (SaaS, for the web preview), **36** (financial services; may be unnecessary because the app moves no money; the attorney decides).
- **Jurisdictions:** EU (EUIPO), Poland (UPRP, via TMview), US (USPTO), international (WIPO Madrid), plus UK and FR because of hits. Markets: EN and PL first.
- **No personal data** was used in any query. No files were uploaded to any third-party service.

## Method and reachability

| Source | This run | Coverage |
|---|---|---|
| 1. Reverse image search (Google Lens, Bing Visual Search) | Needs an image upload; the agent did not upload the mark. Text searches for look-alike marks instead. | **Blocked** (upload). Manual step M1. |
| 2. WIPO Global Brand Database | Altcha CAPTCHA (deep screen); not retried. | **Blocked.** Indirect: Madrid IRs designating the US appear in the USPTO data (YIMBLY, IR 1834893). Manual step M4. |
| 3. EUIPO eSearch plus / TMview (incl. UPRP) | JavaScript application and WAF "Request Rejected" (deep screen); not retried. Web searches of indexed INPI / UK IPO pages for RIMBI and RIMBLI. | **Blocked.** Indirect only. Manual steps M2, M3. |
| 4. USPTO Trademark Search | The deep screen queried the public search backend directly (40+ word-mark queries; zero RIMBLI/RIMBLY/RIMBLE/RIMBI/RIMBL records). **In this run a repeat query to the same backend was refused by the agent's permission policy** and was not retried; design codes were therefore not searched. | Word marks: **direct, reused** from the deep screen (same day). Design codes: **blocked**. Manual step M5. |
| 5. Web and app stores | Web search; iTunes Search API (public) in PL, GB, DE, US; Google Play search pages in PL and DE (`hl=pl`); rimbi.app fetched. | **Direct.** |

## 1. Reverse image search

**Blocked: needs an upload** (M1). Text searches for look-alike marks in its place (2026-12-05):

- `app logo rounded square outline open top with small tilted square block falling in`
- `fintech OR payments app logo "square bracket" open box icon block dropping into box logo`
- reused from `screen.md`: `Square logo design rounded square outline with small square inside Block Inc trademark`, `fintech app logo open box square bracket with small square block inside icon`

Hits are in "Figurative mark comparison" below. No logo combining an open-top frame with a tilted block dropping in was found.

## 2. WIPO Global Brand Database

**Blocked (CAPTCHA).** Indirect coverage only:

| Mark | Owner | Classes | Status | Link | Similarity |
|---|---|---|---|---|---|
| YIMBLY (Madrid IR 1834893; US 79415261 / 8045355) | Reach Publishing Services Ltd (UK) | 9, 35, 38, 42: e-commerce and shopping apps | Registered (US 2025-12-02); other designations unknown | `deep-screen-rimbli.md` § 1 | **Medium–low.** "YIM-blee" against "RIM-blee"; class 9 overlap; different goods. Check whether the IR designates the EU or PL (M4). |
| NIMBL (IR WO0000001866088, Benelux origin) | not recorded | 12, 25 | Published in UK TMJ 2025/043 | [UK TMJ](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-043/WO0000001866088.html) | Low. Unrelated classes. |
| RIMBLI / RIMBI | — | — | No IR seen in the indexed results or the US data | — | — |

## 3. EUIPO / TMview / UPRP (EU and Poland)

**Blocked.** New queries (web search, 2026-12-05): `"RIMBI" trademark SECRETARAI INPI OR EUIPO OR WIPO`, `"Rimbli"` (extended). Reused queries are listed in `deep-screen-rimbli.md` § 2.

- No EU, PL, FR or UK record for **RIMBLI** appeared. The only "Rimbli" results on the web are this project's own public GitHub issue (#122, which names Rimbli as the new app name) and the dissolved Florida company RIMBLI, LLC (below).
- No indexed INPI, EUIPO or WIPO record for **RIMBI** appeared. The INPI pages returned were for unrelated marks. The rimbi.app home page shows no ® or ™ and no filing number (fetched 2026-12-05); its legal notice claims "the Rimbi trademark" (deep screen). **The filing status of RIMBI is still unknown**, and it is still the key open point: a recent filing would not yet be indexed. Manual step M2.

## 4. USPTO

Word marks: reused from the deep screen's **direct** backend run (same day). **RIMBLI, RIMBLY, RIMBLE, RIMBI, RIMBL: zero records, live or dead.** Design codes: **not searched** (a repeat query was refused by the agent's permission policy; the web UI is JavaScript only). Manual step M5.

| Mark | Serial / Reg. | Owner | Class: goods | Status | Similarity |
|---|---|---|---|---|---|
| **WHIMBLI** | 99146915 / 8452811 | Whimbli LLC (WA) | 42: AI calendar and scheduling SaaS | Registered 2026-09-22 | **Medium.** Same `-IMBLI` ending and length; only the first sound differs. Class 42 overlap; different goods. |
| YIMBLY | 79415261 / 8045355 | Reach Publishing Services Ltd (UK) | 9, 35, 38, 42 | Registered | **Medium–low** (see source 2). |
| SIMBLI | 86896227 / 5121027 | eBoardSolutions, Inc. (GA) | 42: board-governance SaaS | Live | **Medium–low.** Rhymes; unrelated goods. |
| NIMBLY | 50203737 | Kin Keeper LLC (AZ) | 9: app for managing family logistics | Application filed 2026-11-06 | **Low–medium.** A group-coordination app; "NIM-blee". Watch it. |
| WHIMBLE; REMBLY; REMBLE; RAMBL; RAMBLY; RIMBA; RIMBA COLLECTIVE; LIMBLE; NIMBL (×3); NIMBLE (crowded, ~325 records in 9/36/42); RUMBLI; RUMBLE WALLET; NIMBLIC / NIMBLIST | see `deep-screen-rimbli.md` § 1 | various | 9/28/35/36/42 | Registered or pending | Low to low–medium. Different first sound, ending or goods; NIMBLE and RUMBLE are dictionary words in crowded fields. |
| Dead marks (WIMBLY SOCIAL, NIMBLY (Discotech), NIMBLIFY, SIMBLY, BIMBLY, WHIMBLI COMMONS, RIMBLEM) | — | — | — | Dead | Low. |

## 5. Web and app stores (unregistered use)

### New queries (2026-12-05)

- **iTunes Search API**, term × storefront: `rimbli`, `rimbi`, `rimbly`, `limbli`, `brimbli`, `nimbli` × PL, GB, DE, US (24 queries, all completed). This fills the rate-limited gaps of the deep screen.
- **Google Play** search pages, `hl=pl`, storefronts PL and DE: `rimbli`, `rimbi`, `rimbly`, `nimbl`.
- **Web:** `"Rimbli"` (extended), `"Rimbly" OR "Rimble" app split bills OR expenses OR payments`, `nimbl pocket money app card UK nimbl Limited trademark`.

### Results

- **No app named Rimbli** in any App Store storefront queried (PL, GB, DE, US) or in Google Play PL/DE. A store search for "rimbli" returns *Rimble · Le jeu de rimes* first in all four App Store storefronts, and nothing in Google Play PL/DE.
- **Rimbi – Secret Santa** (Secretarai) is returned for `rimbi` in all four App Store storefronts (PL, GB, DE as "Rimbi – Wichteln online", US) and in Google Play PL (`com.secretarai.rimbi`).
- No expense-splitting app with an `-imbli` / `-imbly` / `-imble` name was found.

| Name | Owner | Category | Where | Link | Similarity |
|---|---|---|---|---|---|
| **Rimbi – Secret Santa** | SECRETARAI SAS (Nice, FR) | Group gift exchange: invite by link, guests without the app, group chat, and a group gift where "everyone pledges their share, and Rimbi tracks it" (money moves outside the app). 24 languages including PL. App Store release 2026-11-12 | App Store PL/GB/DE/US, Google Play PL, `rimbi.app` | [App Store](https://apps.apple.com/app/id6826910371), [Google Play](https://play.google.com/store/apps/details?id=com.secretarai.rimbi), [site](https://rimbi.app/en/) | **High.** One letter apart (RIMBI ⊂ RIMBLI), same stress and first syllable, same channel, overlapping audience (friend groups) and an overlapping feature (tracking each member's share of a group cost). Live in Poland. Claims a trademark; filing status unknown. |
| **nimbl: Pocket Money App & Card** | nimbl Limited (UK) | Finance: prepaid debit card and app for children; family and friends can send money by link | App Store GB (returned for `nimbli`), nimbl.com | [Finder review](https://www.finder.com/uk/banking/childrens-banking/nimbl-review) | **Low–medium.** New in this run. A consumer finance app with a friends-and-family angle, but "NIM-bul" against "RIM-blee" differs in the first sound and the ending; UK only. Its trademark status was not checked (M4). |
| Wimbli | Oscasavia | Social / local events | App Store (CA, MX; not PL/GB/DE/US), Google Play | `deep-screen-rimbli.md` § 5 | **Medium–low.** One letter (W/R); a group app without money features. |
| Rimble (Rimble.io) | Rimble (US) | B2B esports odds and betting data | Web | [Crunchbase](https://www.crunchbase.com/organization/rimble) | **Medium–low.** Close in sound; adjacent to money, not consumer. |
| Nimbbl | Bigital Technologies (IN) | B2B payment gateway | Web | [CB Insights](https://www.cbinsights.com/company/nimbbl) | Low–medium. Payments, India, different sound. |
| Nimbli: Screen time, done well | Develops Hungary Kft. | Education | App Store PL/DE | [App Store](https://apps.apple.com/pl/app/nimbli-screen-time-done-well/id6769083435) | Low–medium. Variant in use; unrelated goods. |
| Rimble · Le jeu de rimes | Jasspym Studio LLC | Word game | App Store (all four), Google Play | [App Store](https://apps.apple.com/us/app/rimble-le-jeu-de-rimes/id6810634532) | Low–medium. First store result for "rimbli" today. |
| Rimbly Edge Lighting Colors | uneapps | Personalization | Google Play (also PL/DE) | [Google Play](https://play.google.com/store/apps/details?id=com.uneapps.edgelighting) | Low. |
| Rimblo; Rimb; Rimly; Rimbo; Rembly | various | Sports, business, tools | App Store US / Google Play | `deep-screen-rimbli.md` § 5 | Low. |
| Limble, Limble CMMS | Limble Solutions | Maintenance software (B2B) | App Store (returned for `limbli`) | — | Low. |
| Nimble, Nimbly, Nimbl Aviation and other Nimble* apps | various | various | App Store | — | Low. Dictionary word, crowded. |
| RIMBLI, LLC | unknown (Florida) | none stated | Sunbiz; filed 2017, **dissolved 2019** | [Sunbiz](https://search.sunbiz.org/Inquiry/corporationsearch/SearchResultDetail?inquirytype=EntityName&directionType=ForwardList&searchNameOrder=RIMBLI+L170002200910&aggregateId=flal-l17000220091-f33c396e-8d2c-4e19-8e81-d1e8e8cecd7e&searchTerm=RIMASIL+CORP&listNameOrder=RIMBACHPUBLISHING+F930000048070) | Identical name, dissolved. Low. |
| UK / PL companies | — | — | Companies House, KRS/CEIDG (web) | `deep-screen-rimbli.md` § 4 | No active Rimbli company. Low. |

## Figurative mark comparison

The symbol is unchanged from the Kwitz screen, so those comparisons carry over. What makes it distinctive: an **open-top** rounded-square frame, a **separate** smaller block **tilted −15°** and set above centre, moving into the opening; flat violet, or a white frame with a lime block. The Rimbli wordmark repeats the tilted block as the dot of the last i.

| Mark | Owner | Field / classes | Link | Similarity |
|---|---|---|---|---|
| **Square "Jewel"** (a smaller square centred in a rounded-square outline) | Block, Inc. | Payments, POS; classes 9, 36, 42 among others; a famous mark | [Square brand](https://brand.squareup.com/logo), [logo history](https://fabrikbrands.com/square-logo-history-square-payment-logo-symbol-and-evolution/) | **Medium** (unchanged from `screen.md`). Same basic idea, a square in a rounded square, in payments; at app-icon size both read that way. Differences: the open top, the tilted off-centre block, the thick flat frame, the colours. Famous marks get wider protection (EU reputation, US dilution). |
| Bold Integrated Payments (refreshed identity) | Bold Integrated Payments (US) | Payments; brackets replace the "o", the favicon puts a "b" between brackets | [news](https://www.gorspa.org/bold-integrated-payments-unveils-refreshed-brand-identity/) | Low. Bracket motif in payments, but paired brackets around a letter, not an open-top frame with a block. New in this run. |
| Rhombu (fintech brand refresh) | designer portfolio concept | Fintech; lime rhombus with a negative-space bracket | [Contra](https://contra.com/p/AsXQv67g-brand-refresh-for-rhombu-fintech-app) | Low. Shares the lime colour only. |
| Rimbi logotype "rımbı" | SECRETARAI SAS | see source 5 | [rimbi.app](https://rimbi.app/en/) | **Low as a figurative mark**, but it adds to the word conflict. Its lowercase logotype uses dotless ı and Bricolage Grotesque. The Rimbli wordmark has moved to Saira with square and block dots, so the letterforms now differ. Keep it that way. |
| KWIT logo (US 88821232) | KWIT SAS | Class 9 | `screen.md` | No longer relevant: its conflict was with the word KWITZ. |
| Generic box / bin / `[ ]` icons; category marks (Splitwise, Tricount, Settle Up, Splid, Cash App, Venmo, PayPal, Revolut, BLIK) | — | — | `screen.md`, `brief.md` | Low. None uses an open frame with a dropped block or violet with lime. The "container" reading stays a design note, not a conflict. |

## Typeface licence position

The wordmark is set in **Saira** (Omnibus-Type, via `github.com/google/fonts`, `ofl/saira/`), licensed under the **SIL Open Font License 1.1**, "Copyright 2020 The Saira Project Authors". The OFL permits use in a logo; the masters hold outlines only. The build now pins a google/fonts commit and SHA-256 in `final/source/fetch_fonts.py` (commit 00a1672). Saira's `OFL.txt` (google/fonts `main`, checked 2026-12-05) declares **no Reserved Font Name**. Because Saira is a public typeface, its letter shapes are not exclusive: protection for the wordmark comes from the word RIMBLI and the block i-dot, not from the letters. No stock assets, icon-library glyphs or brand-name prompts were used.

## IP position

Stated per `references/legal.md`:

- **Screen result (2026-12-05):** not "no close hits". The hits are:
  - **High (use, adjacent goods, same channel):** **Rimbi – Secret Santa** (SECRETARAI SAS, FR). One letter from RIMBLI, live in PL/GB/DE/US, tracks each member's share of a group gift, claims a trademark. Filing status not verified.
  - **Medium (registered):** WHIMBLI (US reg. 8452811, class 42).
  - **Medium (figurative):** Square's "Jewel" (Block, Inc.), a famous payments mark: a square in a rounded square.
  - **Medium–low:** YIMBLY (IR 1834893, classes 9/42), SIMBLI (US, class 42), Wimbli (events app), Rimble (esports betting data).
  - **Low–medium:** nimbl (UK pocket-money card app, new in this run), NIMBLY (US class 9 application, family logistics), Nimbbl (India payments), Nimbli, Rimble word game.
  - Everything else found is low (dead, unrelated class, or dictionary words NIMBLE/RUMBLE in crowded fields).
- The EU, PL and international registers were **not searched directly**, USPTO design codes were not searched, and no reverse image search was run. This screen cannot rule out unindexed, very recent or figurative-only marks. The agent does not call the name or the mark clear, available or safe; that is an attorney's verdict.
- **Trademark is the protection that matters.** It comes from distinctiveness, clearance and registration, and it does not depend on whether a human drew the mark. RIMBLI is a coined word, so it is inherently distinctive; the relative-grounds risk comes from RIMBI.
- **US copyright:** purely AI-generated material is not copyrightable, and prompts alone are not enough; human selection, arrangement and modification can be protected ([USCO Part 2 report](https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf), Jan 2025; *Thaler v. Perlmutter*, D.C. Cir. 2025, cert. denied March 2026). The geometry was written as code by an agent from the human's choices (`provenance.md`); a US filing must disclose and exclude AI-generated content beyond de minimis.
- **EU:** no AI-specific rule; copyright needs human creativity. A Munich court (142 C 9786/25, reported March 2026) denied protection to prompt-generated logos.
- **Simple marks** (a square frame with a block; a word set in a public typeface) often fall below the copyright threshold even when a human draws them (USCO Compendium §§ 906, 914). Expect little or no copyright; rely on trademark.
- **Uniqueness:** no image generator was used, so the "output may not be unique" risk does not apply as such, but simple geometric marks are easy for others to reach independently.

**Recommendations (per `legal.md`):**
- **Designer pass:** a human designer refines curves, optical balance, the Saira kerning and print production.
- **Attorney:** have a trademark attorney run full clearance for RIMBLI (word) and the figurative mark in classes 9, 42 (and 36 if kept) for EU, PL, UK, US and WIPO **before** the first public store release, bundle-ID change or filing, starting with RIMBI.

## Manual steps for the owner

- **M1. Reverse image search.** Render `brand/final/master/symbol-colour.svg` and the app icon to PNG and upload them to Google Lens and Bing Visual Search. Note look-alike marks in payments, finance and group apps.
- **M2. RIMBI first (decision gate).** Search INPI ([data.inpi.fr](https://data.inpi.fr)), EUIPO eSearch plus / TMview and the WIPO Global Brand Database for `RIMBI` and the holder `SECRETARAI` (SIREN 103 272 100). Note filing date, classes and territories. A class 9 filing in FR, EU or via Madrid makes Rimbli HIGH: decide the name with the attorney before more work ships under it.
- **M3. TMview / EUIPO** (covers UPRP): word search `RIMBLI`, `RIMBL*`, `*IMBLI`, `*IMBLY`, `RIMB*`, `NIMBL` in classes 9, 36, 42; figurative search with Vienna category 26.04 (quadrilaterals; pick the subdivisions for squares containing other figures and for incomplete squares) in 9/36/42. Repeat the word search in UPRP e-Wyszukiwarka for Polish national marks.
- **M4. WIPO Global Brand Database** (CAPTCHA): the same words, plus image search with the symbol PNG; open IR 1834893 (YIMBLY) and check whether it designates the EU or PL; look up NIMBL (nimbl Limited, UK).
- **M5. USPTO Trademark Search:** design codes for squares (26.09; confirm the subcodes for squares containing other figures and for incomplete squares) in 9/36/42; TSDR for WHIMBLI 99146915 and watch NIMBLY 50203737.
- **M6. Priority evidence.** Record the first public use of "Rimbli": the public GitHub issue #122 (2026-12-05) is already indexed by search engines, plus domain registration dates and the first store build. Rimbi's App Store release was 2026-11-12.
- **M7. Domains and handles.** `rimbli.app`, `.com`, `.pl`, `.eu` were free on 2026-12-05 (deep screen); registering them is cheap and does not create trademark rights. Reserve `@rimbli` handles.
- **M8. Store check on launch day.** Search the App Store and Google Play for `Rimbli`, `Rimbi`, `Wimbli`, `Nimbli`, `Rimbly` in PL, GB, US and DE on a device.
- **M9. Attorney.** Take this file and `deep-screen-rimbli.md` to a trademark attorney before launch or filing.

## Sources (fetched or queried, 2026-12-05)

- iTunes Search API `https://itunes.apple.com/search` (terms and storefronts in source 5); Google Play search pages (`hl=pl`, `gl=PL` and `gl=DE`)
- [Rimbi site](https://rimbi.app/en/), [Rimbi App Store](https://apps.apple.com/app/id6826910371), [Rimbi Google Play](https://play.google.com/store/apps/details?id=com.secretarai.rimbi)
- [nimbl review (Finder UK)](https://www.finder.com/uk/banking/childrens-banking/nimbl-review)
- [Bold Integrated Payments identity](https://www.gorspa.org/bold-integrated-payments-unveils-refreshed-brand-identity/), [Rhombu (Contra)](https://contra.com/p/AsXQv67g-brand-refresh-for-rhombu-fintech-app), [Square brand: logo](https://brand.squareup.com/logo), [Square logo history](https://fabrikbrands.com/square-logo-history-square-payment-logo-symbol-and-evolution/)
- [Florida Sunbiz RIMBLI LLC](https://search.sunbiz.org/Inquiry/corporationsearch/SearchResultDetail?inquirytype=EntityName&directionType=ForwardList&searchNameOrder=RIMBLI+L170002200910&aggregateId=flal-l17000220091-f33c396e-8d2c-4e19-8e81-d1e8e8cecd7e&searchTerm=RIMASIL+CORP&listNameOrder=RIMBACHPUBLISHING+F930000048070), [UK TMJ NIMBL IR](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-043/WO0000001866088.html)
- Reused: `brand/legal/deep-screen-rimbli.md` (USPTO backend run, domains, linguistics, companies), `brand/legal/screen.md` (figurative comparison), `brand/final/variations/rimbli/notes.md` (wordmark and font)
