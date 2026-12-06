# Rimbli deep name screen

**Overall risk: MEDIUM, close to HIGH because of one hit.**

**Verdict.** No exact RIMBLI mark, company, app or live domain was found in any source the agent could reach on 2026-12-05. This includes a direct query of the USPTO search backend, which worked, and UK Companies House. The coinage is clean in EN, PL, DE and NO/SV. The risk is one near-identical name. **Rimbi** (one letter shorter, "RIM-bee" against "RIM-blee") is a live iOS and Android app from the French company SECRETARAI SAS. It was released on the App Store on 2026-11-12 and is available in the PL, US and GB storefronts. It is a Secret Santa app with group features close to Kwitz's: invite friends by link, guests without the app, and a "group gift" where everyone pledges a share and the app tracks it. It is marketed in 24 languages, Polish included, on `rimbi.app` (registered 2026-10-28). Its legal notice claims "the Rimbi trademark". The agent could not see whether Rimbi has an FR, EU or international filing, because those registers block automated access. If a RIMBI filing in class 9 exists, an EU opposition against RIMBLI in class 9 is plausible: the marks share the same first five letters and the same stress, and the goods are identical. The registered marks that come next are weaker (medium similarity or less): WHIMBLI (US, class 42, AI calendar SaaS, registered 2026-09-22), YIMBLY (international registration with US class 9/42 e-commerce software, Madrid IR 1834893) and SIMBLI (US class 42). Wimbli (an events app) and Nimbbl (an Indian payments company) remain low. **Recommendation:** go to an attorney, and ask them first to search FR (INPI), EUIPO and WIPO for RIMBI / SECRETARAI. If RIMBI is filed in class 9, treat Rimbli as HIGH and consider a different name. If it is not filed, the remaining risk is moderate and mostly practical: store and search confusion with Rimbi.

Step 7 of the logo-design process (`references/legal.md`), name part only. **Not legal advice.** This is an agent's desk screen of public sources. It documents what was found. It does not clear the name: a trademark attorney does that. Format follows `brand/legal/screen.md` (Kwitz screen).

- **Date of all searches:** 2026-12-05.
- **Subject:** the word mark `Rimbli` (pure coinage; nimble + ramble per `name-longlist-3.md`), and its variants Rimbly, Rimble, Rimbl, Rimbi, Rumbli, Nimbli, Nimble, Nimbbl, Wimbli, Whimbli, Limbli, Brimbli, Rembly/Remble, Rambl/Rambly, Rimba, plus wildcards (`rimbl*`, `*imbli*`, `*imbly`, `r?mbli`, `r?mbly`, `ri?bli`, `rim?li`).
- **Goods and services:** a free mobile app (iOS, Android) and web group preview for splitting shared expenses between friends. It does not move money (`brief.md`).
- **Nice classes screened:** **9** (downloadable software), **42** (SaaS, for the web preview), **36** (financial services; may be unnecessary because the app moves no money; the attorney decides).
- **Jurisdictions:** US (USPTO, directly), EU / PL (EUIPO, UPRP via TMview: indirect only), international (WIPO: indirect only), UK (Companies House directly, UK IPO journal indirectly), FR (because of the Rimbi hit).
- **No personal data** was used in any query. No files were uploaded.

## Method and reachability

| Source | What happened | Coverage |
|---|---|---|
| **USPTO Trademark Search** | The web page is a JavaScript app, but its public search backend (`tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch`, no key needed; the same endpoint the page itself calls) answered JSON. 40+ word-mark queries were run, including wildcards. | **Direct.** Word marks only; design codes not searched. |
| TMview (EUIPO + UPRP + national offices) | One POST to the search API returned "Request Rejected" (WAF). Not retried. | Indirect (web search of UK IPO journal pages, aggregator pages). |
| EUIPO eSearch plus | JavaScript application; the request timed out with no content. | Indirect, as above. |
| WIPO Global Brand Database | Returned an Altcha CAPTCHA. Not attempted further. | Indirect: Madrid IRs that designate the US show in the USPTO data (e.g. YIMBLY, IR 1834893). |
| UPRP (Poland) e-Wyszukiwarka | Not attempted directly (JavaScript, and covered by TMview). | Indirect only; manual step M2. |
| INPI (France) | Not attempted (data.inpi.fr API needs an account). Web search for RIMBI on data.inpi.fr returned nothing relevant. | Indirect; manual step M3. |
| Apple App Store | iTunes Search API (public, no key), storefronts us, gb, pl, de. Partly rate-limited (HTTP 403 "Rate limit exceeded", shared with other agents on the same IP). See the source 5 table for which queries completed. | Partial (direct). |
| Google Play | Public search pages `play.google.com/store/search?q=…` and app detail pages, fetched with curl (US storefront, `hl=en`). | Direct for 6 terms. |
| UK Companies House | Public search page, 4 terms. | Direct. |
| OpenCorporates | HTTP 403 on the search page. | Not checked; manual step M6. |
| Polish KRS / CEIDG | Via web search only (the official KRS/CEIDG search pages are JavaScript forms). | Indirect. |
| Domains | `whois` (Verisign, NASK, EURid, DENIC, nic.io, .co), Google Registry RDAP for `.app`, rdap.org. | Direct. |
| Urban Dictionary | Public JSON API `api.urbandictionary.com/v0/define`. | Direct. |

## 1. USPTO (direct, word marks)

Queries (2026-12-05, field `wordmark`): `rimbli`, `rimbli*`, `rimbl*`, `*imbli`, `*imbli*`, `*imbly`, `rimbi`, `rimbe*`, `rymbl*`, `ryml*`, `rymbli`, `rhymbl*`, `brimbl*`, `limbl*`, `wimbl*`, `whimbl*`, `nimbli*`, `nimbbl*`, `nimbl`, `nimbly`, `nimble` and `nimble*` (filtered to classes 9/36/42), `rumble` and `rumbl*` (filtered to 9/36/42), `rimba*`, `remble`, `rembly`, `rambl`, `rimby`, `rimble`, `rimbel`, `rimbley`, `rimbo`, `rimbble`, `rimbly`, `r?mbli`, `r?mbly`, `ri?bli`, `rim?li`, `trimbli`, `grimbli`, `primbli`, `krimbli`, `yimbly`, `whimble`.

**RIMBLI, RIMBLY, RIMBLE, RIMBI, RIMBL: zero records (live or dead).** Hits:

| Mark | Serial / Reg. | Owner | Class: goods | Status | Similarity |
|---|---|---|---|---|---|
| **WHIMBLI** | 99146915 / **8452811** | Whimbli LLC, Seattle WA | 42: AI SaaS for calendar management, scheduling, "life coordination" | **Registered 2026-09-22**; first use in commerce 2026-04-28 | **Medium.** Same `-IMBLI` ending and length; differs only in the first sound (W/WH against R). Class 42 overlaps with the web preview, but the goods differ (calendar against expense splitting). The strongest registered mark found. |
| **YIMBLY** | 79415261 / 8045355 (Madrid IR **1834893**) | Reach Publishing Services Ltd (UK; publisher of Mirror/Express) | 9, 42, 35, 38: online shopping apps, e-commerce platforms, "user authentication for e-commerce transactions" | Registered 2025-12-02 | **Medium–low.** Aurally "YIM-blee" against "RIM-blee": a rhyme, with a different first sound. Class 9 software overlap. As a Madrid IR from the UK, it probably also designates other territories (EU unknown; check in M4). |
| **SIMBLI** | 86896227 / 5121027 | eBoardSolutions, Inc. (GA) | 42: board-governance SaaS | Live (§ 8 accepted) | **Medium–low.** Rhymes; one letter different; class 42; unrelated goods (school-board governance). |
| WHIMBLE | 97691505 / 8106004 | Whimble Care Inc. (CA) | 9, 42: platform connecting patients with family, friends and caregivers | Registered | Low–medium. Different first sound and ending (-ble). |
| REMBLY | 88782417 / 6135516 | Rembly Corp (MA) | 42: SaaS for communication and data analytics | Registered | Low–medium. "REM-blee" against "RIM-blee"; class 42; unrelated goods. |
| REMBLE | 97163981 / 7027734; 97163985 / 7027736 | Remble Inc. (DE) | 9, 42: mental-health coaching software | Registered | Low. |
| RAMBL | 97572878 / 7188172 | RAMBL Ltd (UK) | 9, 42: content-sharing software | Registered | Low. |
| RAMBLY | 98280617, 98280684 | Modaramo Media, Inc. (NY) | 35, 42, 45: social networking | Registered | Low. |
| RIMBA | 99026093 / 7983039 | Rimba, Inc. (SF) | 42: AI agents and workflow SaaS (combined mark) | Registered 2025-10-14 | Low. Ends -BA. |
| RIMBA COLLECTIVE | 79369284 / 7525622 | Rimba Collective Pte. Ltd. (SG) | 35, **36**, 44 | Registered | Low. |
| LIMBLE (several) | 88019096 / 5675242; 99615231; 99945170; 99945199 | Limble Solutions, Inc. | 9, 42: maintenance-management software | Registered / pending | Low. -BLE, different first letter, B2B goods. |
| NIMBL | 90696109 / 7081418 | Nimbl Mortgage, LLC (NC) | **36**: mortgage lending | Registered | Low. Different first sound; class 36. |
| NIMBL | 86508490 / 4803441; 98451728 / 8034142 | NIMBL LLC (CO); AviationManuals LLC | 42; 9/42 | Registered | Low. |
| NIMBLE (~325 records in 9/36/42) | e.g. 97743066 / 7285986 and 97743127 / 7285996 | Grey Mountain Holdings, Inc. | **36**: banking, mobile banking | Registered | Low. NIMBLE is a dictionary word used by many owners (a crowded field), which narrows each owner's scope. RIMBLI ≠ NIMBLE in its first sound and ending. |
| NIMBLY | 50203737 | Kin Keeper LLC (AZ) | 9: app for "managing family logistics" | New application, 2026-11-06 | Low–medium. Family/group coordination app; "NIM-blee" against "RIM-blee". Watch it. |
| NIMBLY; NIMBLY THE SNAPPY SHOPKEEPER | 87465449 / 5607939 | Revolution Dancewear, LLC | 42: order-processing software | Live | Low. |
| NIMBLIC; NIMBLISTIC; NIMBLIST | 99755291; 97698545; 87230238 | various | 9 (hardware); 35/38/41 (class 36 cancelled) | Live | Low. |
| RUMBLI | 99774370 | DataFeel Inc. | 28: plush toys | Allowed 2026 | Low. Unrelated class. |
| RUMBLE WALLET | 99240420 | Rumble Inc. | 9: crypto wallet app | Allowed | Low. RUMBLE is a dictionary word; different vowel and ending. |
| Dead: WIMBLY SOCIAL (9/35/41/42), NIMBLY (Discotech, 9/36/42), NIMBLIFY (35/36/42), SIMBLY (9), BIMBLY (28), WHIMBLI COMMONS (35), RIMBLEM (20) | — | — | — | Dead / abandoned / cancelled | Low. Dead. Listed for completeness. |

## 2. EUIPO / TMview / UPRP (EU and Poland)

**Not reachable directly** (TMview WAF rejection, EUIPO JavaScript). Web searches (2026-12-05): `"RIMBLI" OR "RIMBLE" EUIPO trade mark OR "Trade Mark Journal"`, `"RIMBI" trade mark UK OR EUIPO OR WIPO class 9`, `"RIMBI" marque INPI OR EUIPO OR "trade mark" Secretarai`, `"Rimbli" OR "Rimbly" site:pl`.

- No EU, UK or Polish record for RIMBLI, RIMBLY, RIMBLE or RIMBI appeared in the indexed results (UK IPO Trade Mark Journal pages, data.inpi.fr pages).
- NIMBL (Benelux-origin IR WO0000001866088, classes 12 and 25; [UK TMJ](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-043/WO0000001866088.html)) came up. Low: unrelated classes.
- **The Rimbi question is open.** SECRETARAI SAS claims "the Rimbi trademark" on its legal notice ([rimbi.app legal notice](https://rimbi.app/en/legal-notice)). A FR, EU or Madrid filing in class 9 would not necessarily be indexed yet: the app launched in Oct–Nov 2026, and new filings take weeks to appear. Manual steps M2–M4.

## 3. WIPO Global Brand Database

**Unreachable (CAPTCHA).** Indirect coverage: Madrid IRs that designate the US appear in the USPTO data above (YIMBLY, IR 1834893). No IR for RIMBLI or RIMBI was seen there. Manual step M4.

## 4. Web, company registers

Queries (web search, 2026-12-05): `"Rimbli"` (extended), `"Rimbli" app OR company OR trademark`, `"Rimbly" OR "Rimbl" app OR company OR trademark`, `"Nimbli" app OR trademark OR company`, `"Limbli" OR "Brimbli" OR "Rumbli" app OR company`, `"RIMBLE" trademark class 9 OR class 42 OR class 36`, `Rimble app`, `"Rimbli" OR "Rimbly" app store OR "Google Play" OR startup` (extended), `Nimbbl payment gateway trademark`, `Wimbli app events social`, `Whimbli app`, `Whimbli calendar app Seattle AI scheduling`, `"Rimbli" KRS OR CEIDG OR "sp. z o.o." OR firma`, `"Rimbli" Schweiz OR schweizerdeutsch`, `Secretarai Rimbi`. Direct fetches: rimbi.app (EN, PL, legal notice), rimble.app, Companies House.

| Name | Owner | Category | Jurisdiction | Link | Similarity |
|---|---|---|---|---|---|
| RIMBLI, LLC | unknown (Florida LLC) | none stated | US-FL; filed 2017-10-24, **voluntarily dissolved 2019-01-16** | [Sunbiz](https://search.sunbiz.org/Inquiry/corporationsearch/SearchResultDetail?inquirytype=EntityName&directionType=ForwardList&searchNameOrder=RIMBLI+L170002200910&aggregateId=flal-l17000220091-f33c396e-8d2c-4e19-8e81-d1e8e8cecd7e&searchTerm=RIMASIL+CORP&listNameOrder=RIMBACHPUBLISHING+F930000048070) | Identical name, but dissolved; no trading found. Low. |
| **Rimble** (Rimble.io) | Rimble (Sehaj Chawla, Shivam Shorewala; Berkeley/SF) | B2B esports odds and betting data; funded (Sharp Alpha) | US | [Crunchbase](https://www.crunchbase.com/organization/rimble), [F6S](https://www.f6s.com/company/rimble.io) | **Medium–low.** "RIM-bul" against "RIM-blee": close in sound and spelling. The field (betting data, B2B) is adjacent to money but not consumer. No USPTO mark found for RIMBLE. Owns `rimble.com`? (registered 2005 via MarkMonitor; owner not confirmed). |
| Rimble (3D website builder) | unknown | AI website builder for small businesses | — | [rimble.app](https://rimble.app) (`.app` registered 2026-03-30) | Low–medium. Unrelated goods. |
| Rimble (ConsenSys design system) | ConsenSys | Open-source Web3 UI kit | — | [GitHub](https://github.com/ConsenSys/rimble-app-demo) | Low. Developer tool, mostly inactive. |
| Nimbbl | Bigital Technologies Pvt Ltd (India, founded 2020; Peak XV-backed) | Payment gateway / checkout orchestration | IN | [CB Insights](https://www.cbinsights.com/company/nimbbl), [Shopify app](https://apps.shopify.com/nimbbl-payments) | **Low–medium.** Payments, but B2B and India-focused. Sound "NIM-bul" against "RIM-blee". No US or EU mark seen. |
| UK Companies House: `rimbli`, `rimbly`, `rimble`, `rimbl` | — | — | UK | [search](https://find-and-update.company-information.service.gov.uk/search/companies?q=rimbli) | No RIMBLI or RIMBLY company. RIMBLE LIMITED (07437428) **dissolved 2017**. RIMBLADES LIMITED (wheel protectors) active. Low. |
| Polish KRS / CEIDG (web) | — | — | PL | — | No RIMBLI company found. Nearest: Rimb Sp. z o.o. (Bydgoszcz, construction), Rimor, Rimlok, Rimek. Low. |
| Wykop.pl user "Rimble" | individual | forum account (2016) | PL | [wykop](https://wykop.pl/ludzie/Rimble/wpisy/plusowane/strona/9) | Low. |

## 5. App stores

### Apple App Store (iTunes Search API, 2026-12-05)

Completed queries (term × storefront): `rimbli` us/gb/pl/de; `rimbly` us/gb/pl/de; `rimble` us/gb/pl/de; `rimbl` us/gb/pl/de; `rimbi` us/de; `wimbli` us/gb/pl/de; `nimbli` us/gb/pl; `rumbli` pl/de; `brimbli` us; `nimbbl` us. Lookup by ID (`/lookup?id=6826910371,6747738220`) in pl/us/gb. **Rate-limited (not completed): see the "App Store coverage" note below.**

No app named **Rimbli** or **Rimbly** in any storefront queried.

### Google Play (web search pages, US storefront, 2026-12-05)

Queries: `rimbli`, `rimbly`, `rimble`, `wimbli`, `nimbli`, `rimbi`. No app named **Rimbli**.

### App hits (both stores)

| Name | Owner | Category | Store / where | Link | Similarity |
|---|---|---|---|---|---|
| **Rimbi – Secret Santa** (DE: "Rimbi – Wichteln online"; PL site: "Losowanie na mikołajki") | **SECRETARAI SAS** (Nice, FR; RCS 103 272 100) | Lifestyle. **App Store release 2026-11-12, available in the PL, US and GB storefronts (lookup API), 24 languages.** Group gift exchange: invite a group by link, **guests without the app**, group chat, polls, and a **group gift where "everyone pledges their share, and Rimbi tracks it"** (money goes outside the app). Free up to 20 people, then a yearly plan. 24 languages including PL; data in France. Play: 100+ installs, updated 2026-11-23 | App Store (us, de), Google Play, `rimbi.app` | [App Store](https://apps.apple.com/app/id6826910371), [Google Play](https://play.google.com/store/apps/details?id=com.secretarai.rimbi), [site](https://rimbi.app/en/) | **HIGH.** One letter apart (RIMBI ⊂ RIMBLI); same stress and first syllable; same channel (app stores, class 9 software); overlapping audience (friend and family groups) and an overlapping feature (tracking each member's share of a group cost); active in Poland. The owner claims a trademark. It launched before Rimbli would. Its site also uses the **Bricolage Grotesque** typeface, which the current Kwitz wordmark uses: a Rimbli wordmark in that face would look even closer. |
| **Wimbli** | Oscasavia (Oscasavia Birungi) | Social networking / events: local events and meetups, event group chats; early access; Play 1K+ installs | App Store, Google Play | [App Store](https://apps.apple.com/ca/app/wimbli/id6747738220), [Google Play](https://play.google.com/store/apps/details?id=com.oscasavia.wimbli) | **Medium–low.** One letter (W/R); a social group app, but no money features. **Not returned by the API in the US, GB, PL or DE storefronts** (search and lookup); its listings are in CA/MX and other storefronts. No mark found (the USPTO has only dead WIMBLY SOCIAL and the unrelated WHIMBLI). |
| Nimbli: Screen time, done well | Develops Hungary Kft. | Education (screen-time app) | App Store (pl) | [App Store](https://apps.apple.com/pl/app/nimbli-screen-time-done-well/id6769083435) | Low–medium. Variant Nimbli in use; unrelated goods. |
| Rimble · Le jeu de rimes | Jasspym Studio LLC | Word game (French rhymes) | App Store (all four storefronts), Google Play (1+ installs) | [App Store](https://apps.apple.com/us/app/rimble-le-jeu-de-rimes/id6810634532) | Low–medium. Close name; unrelated category. This is what a store search for "rimbli" returns first today. |
| Rimblo: Padel Score by Voice | individual developer | Sports | App Store (us) | [App Store](https://apps.apple.com/us/app/rimblo-padel-score-by-voice/id6829252975) | Low. |
| Rimbly Edge Lighting Colors | uneapps | Personalization | Google Play (100+) | [Google Play](https://play.google.com/store/apps/details?id=com.uneapps.edgelighting) | Low. Same spelling as the variant Rimbly; unrelated goods. |
| Rimb | Rimb Inc | Business (robot-training video capture) | Google Play (100+) | [Google Play](https://play.google.com/store/apps/details?id=com.rimb.mobile) | Low. |
| Rimly; Rimbo; Rembly | Life.P; GenVox Inc; individual | Tools; AI news digests; flashcards | Google Play | — | Low. |
| Nimbly, Nimblist, Nimblis, Nimbl Aviation | various | Productivity, puzzles, aviation | Google Play | — | Low. |
| Category context (Splitwise, Tricount, Settle Up, Splid) | — | Expense splitting | — | `brief.md` | No category app with an `-imbli/-imbly` name was found. |

**App Store coverage note.** The iTunes Search API rate-limited this IP (several agents share it). Queries for `nimbli` de, `limbli` (all four storefronts), `brimbli` gb/pl/de, `rimbi` gb/pl (Rimbi's presence there was confirmed with the lookup API instead) and `nimble` did not complete. Repeat these queries in M7.

## 6. Domains (whois / RDAP, 2026-12-05)

| Domain | Status | Note |
|---|---|---|
| **rimbli.app** | **Not registered** (Google Registry RDAP 404; control `kwit.app` = 200) | |
| **rimbli.com** | **Not registered** (Verisign: "No match") | |
| rimbli.io | Not registered ("Domain not found") | |
| rimbli.pl | Not registered (NASK: "No information available") | |
| rimbli.eu | **Available** (EURid status AVAILABLE) | |
| rimbli.de | Free (DENIC "Status: free") | |
| rimbli.co | Not registered | |
| rimbli.net | Not registered | |
| rimbli.org | Not registered | |
| getrimbli.com, rimbliapp.com, rimbli-app.com, tryrimbli.com, userimbli.com | Not registered | |
| getrimbli.app, rimbliapp.app | Not registered | |
| rimbly.app | Not registered | |
| rimbly.com | **Registered** 2020-11-11 (Namecheap); HTTP 200, TLS misconfigured; content not identified | Variant only. |
| rimble.com | **Registered** 2005-06-03 (MarkMonitor, a brand-protection registrar); no web response | Variant only. Owner not identified. |
| rimble.app | **Registered** 2026-03-30; live (AI 3D website builder) | Variant only. |
| rimbi.app | **Registered 2026-10-28; live (Rimbi Secret Santa)** | The main conflict. |
| rimbi.com | Registered 2005-10-12 (NameBright) | |
| rimbi.fr, rimbi.io | Not registered | |

## 7. Linguistic notes

- **Pronunciation.** English: "RIM-blee" (stress on the first syllable; the `-bli` reads as "blee", as in Rimbli ~ "nimbly"). Polish: "RIM-bli" with penultimate stress, which also falls on the first syllable of a two-syllable word. Polish *ri* is fine in loanwords (Rimini, riposta), and *bli* is a native cluster (*bliski*, *blisko*). **PL and EN speakers pronounce it the same**, with a short i in both. German: "RIM-bli", the same. Low risk of an alternative reading. Only a rare English reader might say "RIME-blee" (as in "rhyme").
- **English.** Not a word. Close real words: *nimble* (light, quick: positive, the intended echo), *nimbly*, *rumble* (a fight, or a deep noise: mildly negative), *ramble*, *rim*. **Slang:** Urban Dictionary has no entry for "rimbli". It has "rimble" ("the innermost thoughts and dreams of a severely intoxicated person"), "timble my rimble" (sexual), "rimbl" (acronym "rolling in my bed laughing") and "Rimblazer" (a crude fart joke). The prefix **"rim"** carries the English sexual slang *rimming*. This is a small, mostly adolescent risk of jokes, comparable to many words that start with "rim" (Rimmel, rimini); it does not attach to "Rimbli" directly. Low.
- **Polish.** No meaning. Near words: *rym* (rhyme), *rymować*; *rympał* (slang: crowbar/jemmy) is far. *Rimbli* does not resemble a Polish vulgarism. Low.
- **German.** No meaning. In **Swiss German** the suffix *-li* is the common diminutive (Müesli, Chuchichäschtli), so Swiss readers may hear "a little Rimb". That is harmless and even friendly. *Rumpel/Gerümpel* (junk) is distant. Low.
- **Norwegian / Swedish / Danish.** *rim* = rhyme / hoarfrost; *bli* = "become". "Rim bli" is not a phrase. Swedish *rimlig* / Danish *rimelig* ("reasonable, fair") sound close, which is a mildly positive echo for fair splitting. Low.
- **Other.** Malay/Indonesian *rimba* = jungle (the RIMBA marks above); Italian evokes *Rimini* in store results. French: *rime* = rhyme (hence the French rhyme game "Rimble"). No negative meaning found.
- **Meaning fit.** The name is a pure coinage with a weak meaning (nimble/ramble). That is strong for distinctiveness, but it gives no "even/settled" cue. This is a brand question, not a legal one.

## 8. What was NOT checked

- **EUIPO, TMview (incl. UPRP), WIPO, INPI registers directly:** blocked (WAF, JavaScript, CAPTCHA, account). Only indexed mirrors were seen. **The Rimbi / SECRETARAI filing status is unknown**, and it is the key open point.
- **USPTO design codes** and pseudo-mark/phonetic matching beyond the wildcard patterns listed.
- **App Store queries rate-limited:** `nimbli` (de), `limbli` (all), `brimbli` (gb/pl/de), `rimbi` search (gb/pl; presence was confirmed through lookup), `nimble` (see the coverage note).
- **Google Play** was searched only in the US/English storefront, not in PL or DE.
- **OpenCorporates** (HTTP 403); **KRS/CEIDG official search forms** (JavaScript; only web search was used); **German Handelsregister**, **French RCS / Pappers** for further SECRETARAI details.
- **Indian trade mark register** (for Nimbbl): out of the target markets.
- **Social handles** (Instagram, TikTok, X `@rimbli`) were not checked.
- **Unindexed or very recent filings** (for example, applications filed in the last weeks) cannot be seen in any indexed mirror.
- No figurative mark exists for Rimbli yet, so no image search was done.

## IP position

Stated per `references/legal.md`:

- **Screen result (2026-12-05):** not "no close hits". The hits are:
  - **High (use, adjacent goods, same channel):** Rimbi – Secret Santa (SECRETARAI SAS, FR). A one-letter difference, a group app with share-tracking for group gifts, live in PL/EU, and the owner claims a trademark. Registration not verified.
  - **Medium (registered):** WHIMBLI (US reg. 8452811, class 42), YIMBLY (US reg. 8045355 / IR 1834893, classes 9/42), SIMBLI (US reg. 5121027, class 42), each one letter away in sound, with different goods.
  - **Medium–low (use):** Rimble (esports betting data, B2B), Wimbli (events app), Nimbbl (Indian payments), NIMBLY (new US class 9 application for a family-logistics app).
  - Everything else found is low (dead, unrelated class, dictionary word NIMBLE/RUMBLE in a crowded field).
- The EU, PL and international registers were **not searched directly**. The agent does not call the name clear, available or safe; that is an attorney's verdict.
- **Trademark is the protection that matters.** A coined word like RIMBLI is inherently distinctive and would register well on absolute grounds. The relative-grounds risk comes from RIMBI.

**Recommendations:**
- **Attorney:** have a trademark attorney run full clearance for RIMBLI (word) in classes 9, 42 (and 36 if kept) for EU, PL, UK, US and WIPO **before** any rename work ships, starting with RIMBI.
- **Designer pass:** when a Rimbli wordmark is drawn, avoid Bricolage Grotesque or anything that resembles Rimbi's lowercase "r ı mb ı" logotype.

## Manual steps for the owner / attorney

- **M1. Rimbi first.** Search INPI ([data.inpi.fr](https://data.inpi.fr)), EUIPO eSearch, TMview and WIPO Global Brand Database for `RIMBI` and for the holder `SECRETARAI` (SIREN 103 272 100). Note filing date, classes and territory. If a class 9 RIMBI mark is filed in FR/EU or via Madrid, decide on the name with the attorney before investing in it.
- **M2. TMview / EUIPO** (covers UPRP): word search `RIMBLI`, `RIMBL*`, `*IMBLI`, `*IMBLY`, `RIMB*`, `RYMBL*` in classes 9, 36, 42; look for WHIMBLI, YIMBLY, SIMBLI, NIMBLY and RIMBLE equivalents in the EU/PL.
- **M3. UPRP** e-Wyszukiwarka: the same words, to catch Polish national marks.
- **M4. WIPO Global Brand Database:** the same words; open IR 1834893 (YIMBLY) and check its designations (EU? PL?).
- **M5. USPTO TSDR:** confirm the status of WHIMBLI 99146915 (registered 2026-09-22) and watch NIMBLY 50203737 (Kin Keeper, family logistics app, filed 2026-11-06).
- **M6. Company registers:** OpenCorporates (`rimbli`), KRS and CEIDG official search, Handelsregister. Confirm that no active Rimbli company exists.
- **M7. App stores:** in the PL, DE, GB and US storefronts search `Rimbli`, `Rimbi`, `Wimbli`, `Nimbli`, `Limbli`, `Rimbly` on iPhone and Android (the agent's App Store run was rate-limited for some terms).
- **M8. Social handles and domains:** reserve `@rimbli` where wanted. Registering `rimbli.app`, `rimbli.com`, `rimbli.pl` and `rimbli.eu` now costs little and keeps the option open while the attorney checks (registration does not give trademark rights).
- **M9. Attorney.** Take this file and the Rimbi finding to a trademark attorney before filing or launch.

## Sources (fetched or queried, 2026-12-05)

- USPTO search backend `https://tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch` (JSON, word-mark queries listed in section 1)
- [Rimbi site](https://rimbi.app/en/), [legal notice](https://rimbi.app/en/legal-notice), [Rimbi PL](https://rimbi.app/pl/), [Rimbi Google Play](https://play.google.com/store/apps/details?id=com.secretarai.rimbi), [Rimbi App Store](https://apps.apple.com/app/id6826910371)
- [Wimbli App Store](https://apps.apple.com/ca/app/wimbli/id6747738220), [Wimbli Google Play](https://play.google.com/store/apps/details?id=com.oscasavia.wimbli)
- [Rimble · Le jeu de rimes](https://apps.apple.com/us/app/rimble-le-jeu-de-rimes/id6810634532), [Rimblo](https://apps.apple.com/us/app/rimblo-padel-score-by-voice/id6829252975), [Rimbly Edge Lighting](https://play.google.com/store/apps/details?id=com.uneapps.edgelighting), [rimble.app](https://rimble.app)
- [Rimble (Crunchbase)](https://www.crunchbase.com/organization/rimble), [Nimbbl (CB Insights)](https://www.cbinsights.com/company/nimbbl), [Florida Sunbiz RIMBLI LLC](https://search.sunbiz.org/Inquiry/corporationsearch/SearchResultDetail?inquirytype=EntityName&directionType=ForwardList&searchNameOrder=RIMBLI+L170002200910&aggregateId=flal-l17000220091-f33c396e-8d2c-4e19-8e81-d1e8e8cecd7e&searchTerm=RIMASIL+CORP&listNameOrder=RIMBACHPUBLISHING+F930000048070)
- [UK Companies House search](https://find-and-update.company-information.service.gov.uk/search/companies?q=rimbli), [UK TMJ NIMBL IR](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-043/WO0000001866088.html)
- iTunes Search API `https://itunes.apple.com/search` (terms and storefronts in section 5), Google Play search pages, `api.urbandictionary.com/v0/define`
- whois: Verisign (.com/.net), PIR (.org), NASK (.pl), EURid (.eu), DENIC (.de), nic.io, .co; Google Registry RDAP (.app)
- `brand/brief.md`, `brand/legal/name-longlist-3.md`, `brand/legal/screen.md`
