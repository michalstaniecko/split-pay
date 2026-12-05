# Tabwick deep name screen

**Overall risk: LOW for conflicts with existing marks. Two practical points are MEDIUM: the `.com` and the main social handles belong to unknown holders, and the `tab` half of the name is weak.**

**Verdict.** No TABWICK trademark, app, live company or live website was found in any source the agent could reach on 2026-12-05. This includes a direct query of the USPTO search backend (no TABWICK, TABWIK, TABWYCK, TAB?ICK or TA?WICK record in software, finance or SaaS) and UK Companies House. No mark, app or company in the classes screened is one letter away. The nearest names are farther off: TABWISE (two unregistered store apps, one of them a tip and bill splitter), TABWRIGHT (US class 42 application for restaurant point-of-sale software, filed 2026-09-14), TAMWICK (US class 25, clothing) and TADWICK (a dead US textile mark and a hamlet near Bath). The real weakness is structural. In this category, **TAB is a descriptive, crowded element**: "tab" is the bill a group runs up. Apps and marks already using it include TABELLO (US reg. 8564531, registered 2026-11-24, for "splitting shared costs among multiple participants"), TABBLE (US, allowed, for splitting and reimbursing costs), KOTAB (US, allowed, same goods), TABS (US reg. 7289629, restaurant payment app), and many store apps (Tab, Tabster, Tabwise, SplitTab, TabSplit, Ninja Tab, ClearTab, three bill-splitting apps called Tabby, plus Tabby the Gulf BNPL fintech). Two things follow. Other TAB- marks are unlikely to block TABWICK, because examiners give the shared descriptive part little weight. But TABWICK's own protection rests on the whole word and mostly on `-WICK`, so it cannot stop others using TAB-. Practical points: `tabwick.com` has been held since 2026-04-30 by an unidentified Cloudflare customer (no website, no A or MX records). `@tabwick` exists, dormant, on Instagram (0 posts) and TikTok ("Tab Wick", created 2018-11-13, 0 videos). An Australian register lists a "Tabwick Pty Limited" (ID 269872, no details). The EU, PL and WIPO registers could not be queried directly. **Recommendation:** Tabwick is a cleaner name to file than Rimbli, because no near-identical live neighbour has been found. Before committing, run the TMview and WIPO queries in M1–M3, and decide whether you can live without `tabwick.com`.

Step 7 of the logo-design process (`references/legal.md`), name part only. **Not legal advice.** This is an agent's desk screen of public sources. It documents what was found. It does not clear the name: a trademark attorney does that. The format follows `brand/legal/deep-screen-rimbli.md` and the five-source method of `brand/legal/screen.md`.

- **Date of all searches:** 2026-12-05.
- **Subject:** the word mark `Tabwick` (EN "TAB-wick"; *tab* = the bill, plus the English place-name ending *-wick*, per `quick-screen-H.md`). Variants and neighbours searched: Tabwik, Tabwyck, Tabbwick, Tabwicks, Tabwhick, Tabick, Tapwick, Tadwick, Tamwick, Tabwise, Tabwright, Tab, Tabs, Tabby, Tabble, Tabello, Wick, Warwick, plus wildcards (`tabw*`, `*bwick*`, `ta?wick`, `tab?ick`, `tabwi?k`, `*wick` in classes 9/36/42).
- **Goods and services:** a free mobile app (iOS, Android) and a web group preview for splitting shared expenses between friends. It does not move money (`brief.md`).
- **Nice classes screened:** **9** (downloadable software), **42** (SaaS, for the web preview), **36** (financial services; possibly unnecessary because the app moves no money; the attorney decides).
- **Jurisdictions:** US (USPTO, directly), EU / PL (EUIPO, UPRP via TMview: indirect only), international (WIPO: indirect only), UK (Companies House directly; UK IPO journal indirectly), AU (one register hit, see section 4).
- **No personal data** was used in any query. No files were uploaded.

## Method and reachability

| Source | What happened | Coverage |
|---|---|---|
| **USPTO Trademark Search** | Public search backend `tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch` (JSON, no key) answered. 30+ word-mark queries, plus field queries that combine a word mark with goods text (for example `wordmark:*tab* AND goodsAndServices:(splitting OR split)`). | **Direct.** Word marks only. Results are capped at 300 per query: `tab` (1,020 records) and `*wick` in 9/36/42 (294) were read only in part. |
| TMview (EUIPO + UPRP + national offices) | POST to the search API returned "Request Rejected" (WAF). | Indirect (web search of UK IPO journal pages). Manual step M1. |
| EUIPO eSearch plus | JavaScript app; the data endpoint returned 404. | Indirect. M1. |
| WIPO Global Brand Database | Altcha CAPTCHA. | Indirect: Madrid IRs that designate the US show up in the USPTO data. M2. |
| UPRP (Poland) | Not attempted directly (covered by TMview). | Indirect only. M3. |
| Apple App Store | iTunes Search API, storefronts us/gb/pl/de, plus a lookup by ID. Rate-limited at first (HTTP 403, shared IP); retried with back-off. | Direct for the terms in section 5. |
| Google Play | Public search pages and app detail pages (US, `hl=en`). | Direct for 6 terms. |
| UK Companies House | Public search page: `tabwick`, `tabwik`, `tadwick`. | Direct. |
| Australian Business Register | ABN Lookup, active and all names: `tabwick`. | Direct. |
| OpenCorporates, KRS/CEIDG, Handelsregister | Not queried directly (403 or JavaScript forms); web search only. | Indirect. M5. |
| Domains | `whois` (Verisign, NASK, EURid, DENIC, nic.io, .co, PIR), Google Registry RDAP for `.app`, `dig`, HTTP. | Direct. |
| Social handles | GitHub API; Instagram and TikTok public profile pages (compared against a random control handle); X could not be checked without logging in. | Direct for GitHub, Instagram and TikTok. |
| Urban Dictionary | Public JSON API. | Direct. |

## 1. USPTO (direct, word marks)

Queries (2026-12-05, field `wordmark`): `tabwick`, `tabwick*`, `tabwik*`, `tabwic*`, `tabw*`, `*bwick`, `*bwick*`, `tadwick`, `tabick`, `tapwick`, `tabweck`, `tabwich`, `tab?ick`, `ta?wick`, `tabwi?k`, `tabwise`, `tabwyck`, `tabbwick`, `tabwicks`, `tabwhick`, `tabwright`, `tab`, `tabs`, `tabby`, `tabble`, `tabello`, `kotab`, `jamtab`, `wick`, `warwick`, `bindwick`, `wizwick`, `pickwick`. Field queries: `wordmark:*tab* AND goodsAndServices:(splitting OR split)` in 9/36/42; `wordmark:*tab* AND goodsAndServices:(bill OR bills OR expenses OR tab OR tabs)` in 9/36/42; `wordmark:*wick` in 9/36/42; `wordmark:*wick* AND goodsAndServices:(splitting OR split OR expenses OR payment*)`.

**TABWICK, TABWIK, TABWYCK, TABWICKS, TABICK, TAPWICK, TABWISE: zero records (live or dead).** `tabw*` returned 17 records, none of them TABWICK. Hits:

| Mark | Serial / Reg. | Owner | Class: goods | Status | Similarity |
|---|---|---|---|---|---|
| **TABELLO** | 99549703 / **8564531** | Lone Hill Ventures LLC (NY) | 9, 42: app for "managing personal finances, tracking expenses, organizing budgets, and **splitting shared costs among multiple participants**" | **Registered 2026-11-24**; first use 2026-05-06; live app on Google Play (500+ installs) | **Low–medium.** Same goods, and the same TAB- start. The endings differ (-ELLO against -WICK), and so do the rhythm (three syllables against two) and the look. Proof that TAB- is already registered in exactly this category. |
| **TABBLE** | 99779977 | TABBLE, LLC (NY) | 9, 42: software for "splitting and reimbursing costs and expenses", "managing group billing", payments | **Notice of allowance** (filed 2026-04-22) | **Low–medium.** Same goods; TAB + a different ending (-BLE). Two dead TABBLE registrations by other owners. |
| **KOTAB** | 99803524 | Joseph A. Horvitz (individual) | 9: app "for splitting and reimbursing costs and expenses"; 36: credit card services | Notice of allowance (filed 2026-05-04) | Low. TAB sits at the end of the mark; different structure. A third TAB-based mark in the category. |
| **TABS** | 97161908 / 7289629 | Tabs Innovation Inc. (DE) | 9, 42: mobile apps for ordering and paying at restaurants and bars | Registered | Low–medium. The bare root, in a payment-adjacent field. TABWICK adds a strong second syllable. |
| TABS | 99320752 | Tabs Platform, Inc. | 35, 42: AI billing and revenue automation | **Final refusal** | Low. Shows that the USPTO refuses TABS for billing software. |
| **TABWRIGHT** | 50103753 | Tabwright LLC (Pinellas Park, FL) | 42: restaurant point-of-sale SaaS, "preparing invoices" | New application, 2026-09-14; **disclaims "TAB"** | **Medium–low.** The closest TABW- mark: same first four letters, a two-syllable TAB + English surname-style ending ("-wright" against "-wick"). B2B restaurant point of sale, not consumer splitting. Its "TAB" disclaimer is direct evidence that the USPTO treats *tab* as descriptive for bill-related software. |
| SUPERTAB, METATAB, ADD TO SUPERTAB, THE INTERNET'S RUNNING TAB | 90474210 / 7238697 and others | Supertab AG (CH) | 9, 35, 36, 42: micropayment "tab" services | Registered | Low. A further TAB family in class 36. |
| TAB | 99614296, 99614319 | Tabmeds Corporation | 9, 36: prescription and claims payment software | Notice of allowance | Low. |
| TAB | 50079129 | Terrasoft Inc | 9, 35, 42 | Pending (response after office action) | Low. |
| TAB; TAB BANK | 85488411 / 4179343; 85221521 / 4018822 | Tab Products Co.; Transportation Alliance Bank | 9 (records software); 36 (banking) | Registered | Low. TAB BANK (class 36) is the only "TAB" bank mark seen; TABWICK is a different word. |
| ROOAM TAB | 99796532 | American Express Marketing & Development Corp. | 9, 36: apps for transactions at restaurants and bars | Pending (office action) | Low. Shows that even AmEx uses TAB as a descriptive tail. |
| TABAPAY | 97384614 / 7885894 | TabaPay, Inc. | 36, 42: payment processing | Registered | Low. |
| TABBY (various) | 98599033; 97203014 | Edelweiss Ventures; Baidu Deutschland | 9: education software; audio software | Pending / suspended | Low. **No live US TABBY mark for the Tabby BNPL fintech was seen** (see section 4). |
| **WICK** | 99839506 | THEWICK, INC (DE) | 9, 36, 42: software connecting retail traders with algorithmic trading strategies | Pending (response after office action) | **Low–medium.** WICK is the distinctive half of TABWICK. Finance software, but trading, not consumer expense splitting. |
| **WICK** | 50174935 | Steak, LLC (CA) | 42: SaaS for cash-flow forecasting, estimates, invoices, project costs | New application, 2026-10-21 | **Low–medium.** Same reasoning: a bare WICK in money-adjacent SaaS. Watch it. |
| WICK | 50135882 | Wick Trade LLC (WY) | 9: self-custodial crypto wallet app | New application, 2026-09-29 | Low–medium. |
| WICK | 99567969, 99567949; 90399012 / 6515914 | Maximal Learning, Inc.; Revily, Inc. | 9/42: student planner; 42: market-research SaaS | Pending; registered | Low. |
| AIR WICK | 97518386; 88583603 / 6154885 | Reckitt Benckiser LLC | 9, 36, 42: apps (including crypto transactions); air-freshener control app | Extension of time granted; registered | Low. A famous mark for air fresheners, but only as AIR WICK. |
| JOHN WICK | 99541103; 97541632 / 7874305 | Summit Entertainment, LLC | 9, 41, 42: films, NFTs | Allowed; registered | Low. A famous film title; TAB-WICK does not evoke it. |
| WARWICK (several) | 76302602 / 2822052 and others | Hans-Peter Wilfer (bass guitars); Warwick Hotels; University of Warwick; Warwick Acoustics | 9, 15, 36, 42 | Registered | Low. The same -WICK place-name shape and stress pattern. "WOR-ick" against "TAB-wick" differ in sound; the goods are unrelated. |
| SEDGWICK; PICKWICK; KESWICK; MARWICK (KPMG) | 75243464 / 2193182 etc.; 98349408 / 7962003; 90866279; 50211739 | Sedgwick Claims Management; Pickwick Capital Partners; Hangzhou Ease; KPMG LLP | 36 (insurance claims; M&A finance); 9 (hardware); 35/36 (business) | Registered / pending | Low. Other place-name -WICK marks in finance; each sits next to its own first syllable. |
| BINDWICK; WIZWICK | 50218648; 50182573 | VijoTech LLC; Barry Bernau | 42: manuscript-formatting SaaS; study-guide SaaS | New applications, Nov / Oct 2026 | Low. A recent run of coined "-WICK" SaaS names. |
| TAMWICK | 50114913-series (filed 2026-11-04) | Tamwick LLC (VA) | 25: clothing | New application | Low. One letter (M/B), but unrelated class. |
| Dead: TADWICK (Milliken, class 24, cancelled), FABWICK (24, abandoned), EBWICK (25, cancelled), TABWARE (Fluor, 9, cancelled), TABWORKS (Xerox, 9, cancelled) | — | — | — | Dead | Low. Listed for completeness. Live TABWARE / TABWAREXI (AssetPoint, 9/42, asset-management software) are low: a different second element. |

## 2. EUIPO / TMview / UPRP (EU and Poland)

**Not reachable directly** (TMview WAF rejection; EUIPO JavaScript and 404 data endpoint). Web searches (2026-12-05): `"TABWICK" OR "TABWIK" trade mark journal OR EUIPO OR WIPO OR UPRP`, `Tabby EU trade mark registration EUIPO "TABBY" financial services`, `"Tabwick" OR "Tabwik" site:pl OR site:de OR site:no`.

- No EU, UK or Polish record for TABWICK or TABWIK appeared in the indexed results (UK IPO Trade Mark Journal pages).
- A UK **"Tabby"** mark in class 30 (UK00004344673, filed 2026-02-24, owner not shown) came up. Low: a food class.
- **Open points:** whether the Tabby BNPL group (Tabby FZ LLC / Tabby Holding) holds EU or Madrid TABBY marks in classes 9/36, and whether any EU TAB-family marks in class 9/36 cover expense splitting. TABBY against TABWICK is low–medium at most (shared descriptive TAB-; -BY against -WICK), but the attorney should see the TAB field as a whole. Manual step M1.

## 3. WIPO Global Brand Database

**Unreachable (CAPTCHA).** Indirect coverage: Madrid IRs that designate the US appear in the USPTO data (for example TAB-IND and TAB BATTERIES; neither is close). No IR for TABWICK was seen. Manual step M2.

## 4. Web, company registers

Queries (web search, 2026-12-05): `"Tabwick"` (extended), `"Tabwick" app OR company OR trademark OR software`, `"Tabwick Pty" OR "Tabwick Pty Ltd" OR "Tabwick Pty Limited"`, `Tabwick surname OR hamlet OR farm OR lane England`, `Tadwick village Somerset OR Bath place name`, `Tabwise tip split bill app`, `"Tabwick" OR "Tabwik" site:pl OR site:de OR site:no`, `Tabby trademark EUIPO buy now pay later`. Direct: UK Companies House, ABN Lookup.

| Name | Owner | Category | Jurisdiction | Link | Similarity |
|---|---|---|---|---|---|
| **Tabwick Pty Limited** | unknown | Listed as an Australian Financial Services **authorised representative**, ID 269872, with no locality, status, licensee or dates | AU | [search-afsl.com mirror](https://search-afsl.com/Australian%20Financial%20Services%20Authorised%20Representatives/dataset-7/name/T/) | **Identical name in financial services, but probably defunct.** ABN Lookup (active **and** cancelled names) returns no "Tabwick" entity, and no trading, website or other mention was found. An ID in the 269xxx range suggests a mid-2000s appointment. Low as a trademark risk; confirm on ASIC Connect (M5). |
| "Tabwick, a point-of-sale app" | shadcn.io template author | Fictional-looking demo brand in a UI template ("Payment Method Onboarding Block") | — | [shadcn.io block](https://www.shadcn.io/blocks/solid/onboarding-payment-method) | Low. The page names no company, site or owner. It shows that someone else has thought "Tabwick" sounds like a payments product: a small risk of a future namesake. |
| The Tab Warwick | The Tab (student news network), University of Warwick edition | Student media | UK | [X @TheTabWarwick](https://x.com/thetabwarwick) | Low. This is what a web search for "Tabwick" returns first today: "Tab" + "Warwick". A search-engine collision, not a mark. |
| Tadwick (hamlet), Tadwick House | — | Hamlet in Swainswick parish near Bath; Grade II farmhouse | UK | [Gazetteer](https://gazetteer.org.uk/place/Tadwick,_Somerset_43666), [Historic England](https://historicengland.org.uk/listing/the-list/list-entry/1232618) | Low. A real place one letter away (B/D). This supports the "English village" feel; a place name gives no one exclusive rights. |
| "Tabwick" as a place or surname | — | — | — | — | **None found.** Tabwick is not a recorded English place name or surname, so it is a genuine coinage. |
| UK Companies House: `tabwick`, `tabwik`, `tadwick` | — | — | UK | [search](https://find-and-update.company-information.service.gov.uk/search/companies?q=tabwick) | No TABWICK or TABWIK company. TADWICK INTERNATIONAL LIMITED and TADWICK ASSOCIATES LTD exist (activity not checked). Low. |
| Tiqwick | unknown developer | Trading app (algorithmic strategies, tips), Google Play, 50+ installs | — | [Google Play](https://play.google.com/store/apps/details?id=com.app.tiqwick.tiqwick) | Low. "TIK-wick" against "TAB-wick"; finance-adjacent; tiny. |
| Polish / German / Norwegian web | — | — | PL, DE, NO | — | No "Tabwick" or "Tabwik" page indexed on .pl, .de or .no. |

## 5. App stores

### Apple App Store (iTunes Search API, 2026-12-05)

Completed queries (term × storefront): `tabwick` us/gb/pl/de; `tabwik` us/pl/de; `tadwick` us/pl/de; `tabwick split` us; `tabwise` us/gb/pl; `tabby split` us; `tab split` us/pl; `tabble` us; `tabello` us (Tabello: Split Bills & Trips, Lone Hill Ventures, Finance); `kotab` us (KoTab: Scan. Claim. Settle., Koda Labs LLC, Finance: the app behind the KOTAB application). Lookup by ID: 6782749406, 6802440251, 6818346427.

**No app named Tabwick or Tabwik in any storefront queried.** `tabwick` returns only unrelated restaurant apps (from REDOQ) and Tabit Guest.

### Google Play (web search pages, US storefront, 2026-12-05)

Queries: `tabwick`, `tabwik`, `tadwick`, `tabwise`, `tabble`, `tabello`. **No app named Tabwick.**

### App hits (both stores)

| Name | Owner | Category | Store | Link | Similarity |
|---|---|---|---|---|---|
| **Tabwise: Tip & Split Bill** | DDJ A1 | Tip calculator and bill splitter ("split evenly or by order"); 1+ installs; updated 2026-10-11 | Google Play | [Google Play](https://play.google.com/store/apps/details?id=com.ddj.angie1.tabwise) | **Medium–low.** The closest live name: TABWI- is shared (5 of 7 letters), and the goods are adjacent (restaurant bill splitting). Ending sounds differ ("-wise" /waɪz/ against "-wick" /wɪk/). No mark was found, and the app is tiny. |
| **Tabwise: Bills & Invoices** | John Doan | Finance: a private ledger of bills and invoices; released 2026-06-22 | App Store (us, gb, **pl**) | [App Store](https://apps.apple.com/app/id6782749406) | **Medium–low.** A different owner from the Play app, with the same name; money-adjacent. Two unrelated Tabwise apps suggest that "Tabwise" is a name people independently reach for, which is evidence that TAB-W- coinages are not rare. |
| **Tabello: Split Bills & Trips** | Lone Hill Ventures (owner of US reg. 8564531) | Expense splitting for groups and trips; 500+ installs; updated 2026-11-30 | Google Play | [Google Play](https://play.google.com/store/apps/details?id=com.lonehill.tabello) | Low–medium. A **direct competitor** with a registered TAB- mark. Different ending. |
| **Tab: Split Bills & Trip Costs** | Nils Rohwer | Group trip expense tracker (released 2026-09-12) | App Store (**pl** storefront) | [App Store](https://apps.apple.com/app/id6802440251) | Low. The bare descriptive word, used as a name in the same category. |
| Tabster: Split Bills Instantly | Tabster.ai | Receipt splitting; 50+ installs | Google Play | [Google Play](https://play.google.com/store/apps/details?id=ai.tabster.app) | Low. TAB + -STER. |
| Split with Tabby: Bill Split; Tabby: Split the Bill; Tabby: Split Bills; Tabby: Split the Tab | techSpeed LLC; John Kealy; Lucas Terra; Carlos Natera | Bill splitting (four separate 2026 apps) | App Store (us) | [example](https://apps.apple.com/app/id6818346427) | Low. Further evidence of how crowded TAB- is. |
| **Tabby: Send, spend and save** | Tabby FZ LLC | BNPL / wallet fintech (Saudi Arabia, UAE, Kuwait) | App Store (us) | [App Store](https://apps.apple.com/app/id1528022364) | Low–medium. A large finance brand on the TAB- root, outside the EU/PL markets. TABBY and TABWICK share only the descriptive TAB-. |
| Tabbi | Tabbi, Inc. | Bar and restaurant discovery; "open a tab from your phone"; 10+ installs | Google Play | [Google Play](https://play.google.com/store/apps/details?id=app.tabbi) | Low. |
| SplitTab; TabSplit; TabScan; Split A Tab; Ninja Tab; ClearTab; Tab – The simple bill splitter; splyt: tab & bill splitter | various | Bill splitting | App Store (us, pl) | — | Low. Descriptive uses of "tab" in the category. |
| Tabit Guest | Tabit Technologies Ltd. | Restaurant POS / guest app | App Store (gb) | — | Low. |

**App Store coverage note.** The iTunes Search API rate-limited this IP at first (several agents share it). The queries above completed after retries with back-off.

## 6. Domains (whois / RDAP, 2026-12-05)

| Domain | Status | Note |
|---|---|---|
| **tabwick.app** | **Not registered** (Google Registry RDAP 404) | Register it first. |
| **tabwick.com** | **Registered 2026-04-30** via Cloudflare (Registrar IANA 1910), expires 2027-04-30, `clientTransferProhibited`, Cloudflare name servers | No A record, no MX, no TXT; no HTTP or HTTPS response. The holder is hidden behind Cloudflare's redacted WHOIS. The registration date (seven months ago) and the name's fit with this exact product make it plausible that someone else is planning a "Tabwick" product, or that it is a speculative hold. It is not for sale through a marketplace. |
| **tabwick.pl** | **Not registered** (NASK: "No information available") | |
| tabwick.eu | **Available** (EURid) | |
| tabwick.de | Free (DENIC) | |
| tabwick.io | Not registered | |
| tabwick.co | Not registered | |
| tabwick.net, tabwick.org | Not registered | |
| gettabwick.com, tabwickapp.com | Not registered | Fallbacks if `.com` cannot be bought. |
| tabwik.app, tabwik.com | Not registered | Misspelling to protect. |
| tabwise.app | Registered | Neighbour only. |
| tabwise.com | Registered 2017-09-04 (Dynadot) | Neighbour only. |

## 7. Social handles (2026-12-05)

| Platform | `tabwick` | Alternatives |
|---|---|---|
| GitHub | **Free** (API 404; no repositories mention "tabwick") | `tabwickapp`, `gettabwick` free |
| npm | Free (registry 404) | — |
| Instagram | **Taken**: an account `@tabwick` with an empty name, 0 posts, 0 followers (a control handle returns the generic "Instagram" page) | `tabwickapp`, `gettabwick`, `tabwick.app` look free |
| TikTok | **Taken**: `@tabwick`, nickname "Tab Wick", created 2018-11-13, 0 videos, 2 followers, public | `tabwickapp`, `gettabwick`, `tabwick.app` free (statusCode 10221) |
| X | **Not checked** (X needs a login; the oEmbed endpoint returned a redirect) | M6 |

Both taken handles look like dormant personal accounts, not a brand. "Tab Wick" as a TikTok nickname is a personal-name pattern; it is not a business.

## 8. Linguistic notes

- **Pronunciation.** English: "TAB-wick" /ˈtæbwɪk/, stress on the first syllable, with no doubt about the reading. The -wick ending is familiar from place names (Warwick, Berwick, Keswick, Alnwick). Some of those drop the *w* ("WOR-ick", "BER-ick"), but in Tabwick the *bw* cluster keeps it audible. **Polish:** the natural reading of an English-looking word is "TAB-vik" /ˈtabvʲik/, with penultimate stress, so the same stress. A naive letter-by-letter reading would make `ck` /tsk/ ("TAB-vitsk"), but Poles know `-ck` from English names (Brunswick, Warwick, "Rick") and read it /k/. German: "TAB-vick", the same shape. Norwegian: "TAB-vik"; *-vik* is a very common Norwegian place-name ending (Narvik, Larvik), so it sounds native.
- **Polish case forms.** Tabwick is a masculine noun ending in a consonant, so it declines like *Warwick* in Polish texts: Tabwick (nom.), **Tabwicka** (gen./acc.: "nie mam Tabwicka", "pobierz Tabwicka"), Tabwickowi (dat.), Tabwickiem (instr.: "rozlicz się Tabwickiem"), w Tabwicku (loc.), Tabwicku! (voc.). **"Tabwicka"** has the same ending as Polish surnames in *-wicka / -wicki* (Nowicka, Ostrowicka), so in the genitive it can look like a woman's surname. That is harmless and rather friendly, but it makes the written form wobble. Copy can avoid declining the name ("w aplikacji Tabwick", "z Tabwick"), which is the usual practice for brands. No vulgar or negative form found. The diminutive "Tabwiczek" is cute, not negative.
- **English.** *Tab* = a running bill ("put it on my tab", "pick up the tab"): the intended meaning, which fits the product exactly. Other senses: browser tab; a tab of a can; tablature; *Tab* the 1960s–2020 Coca-Cola diet soda (discontinued in the US in 2020; the TAB drink mark is class 32, unrelated). **Slang:** Urban Dictionary gives "tab" as a dose of LSD, and as Geordie slang for a cigarette. *Wick*: a candle wick; British idioms "get on someone's wick" (annoy someone) and the vulgar "dip one's wick" (have sex); Urban Dictionary also lists "wick" as slang for penis, and as short for "wicked". Urban Dictionary has **no entry for "tabwick"** (it suggests "tubwick" and "Tawick", both joke personal-name entries). The slang is mild and attaches to the separate words only. A few English jokes about "dip your wick" are possible but unlikely; "get on your wick" (annoying) is the more likely tease. Low.
- **Polish.** No meaning. Near words: *tabu* (taboo), *tabaka* (snuff), *tabletka* and the slang *tabsy* (pills), *taboret* (stool); none is evoked strongly. *Wick* means nothing in Polish. The cold remedy in Poland is sold as *Vicks*, so there is no Wick association. Low.
- **German.** *Wick* is the Procter & Gamble cold-remedy brand (Wick VapoRub, Wick MediNait; class 5). Germans will recognise "Wick" inside "Tabwick", so it may faintly evoke a cold remedy, or *Tablette* + *Wick* ("cold tablet"). This is a light association, not a conflict (class 5 against 9/42, and TABWICK is a single word). *Abwickeln* / *Abwicklung* (to settle or wind up, as in winding up a transaction or a company) is hidden inside "t**abwick**": a neutral-to-apt echo for settling debts, though *Abwicklung* also means liquidation. Low.
- **Norwegian / Danish / Swedish.** Danish *tab* = loss; Norwegian *tap* = loss; Norwegian and Swedish *tabbe* = blunder. So "tab" can carry a faint "loss" or "mistake" echo in Scandinavia. *Vik* = bay, a positive place-name feel; *veke* = wick. Low.
- **Is "tab" too descriptive?** Yes, as a stand-alone element. The USPTO already makes applicants disclaim "TAB" (TABWRIGHT, 2026; TAB TECHNOLOGIES; ERGO TAB) and refused TABS for billing software (99320752, final refusal). Many apps in the category use it. As a whole, though, **TABWICK is a coined, unitary word.** It is not "tab + a generic word": *-wick* says nothing about the goods. Under EU practice it is inherently distinctive and should register on absolute grounds, probably without a disclaimer. The trade-offs are scope and search. (a) Its scope of protection is narrower: a later "TABWISE" or "TABWELL" could argue that the only shared element is the descriptive TAB-, and the attorney should weigh how far that goes. (b) In app-store search, "tab" pulls in dozens of splitters, so the name will rank only on the full word.
- **Meaning fit.** This is the strongest fit of the shortlist: *tab* is literally what the app settles, and the *-wick* place-name ending makes it sound established and friendly. The cost of that meaning is a weaker legal moat than a pure coinage like Rimbli.

## 9. What was NOT checked

- **EUIPO, TMview (incl. UPRP) and WIPO directly:** blocked (WAF, JavaScript, CAPTCHA). Only indexed mirrors were seen. Status of EU/PL TAB- marks in classes 9/36/42 and any EU TABBY (Tabby FZ) filings: unknown.
- **USPTO beyond the 300-record cap** for the broad `tab` (1,020 records) and `*wick` (294) queries; design codes; phonetic pseudo-marks beyond the wildcard patterns listed.
- **The holder of `tabwick.com`** (Cloudflare redacts WHOIS); no historical WHOIS or Wayback lookup was done.
- **X handle**; Instagram and TikTok alternatives were only checked through public profile pages.
- **ASIC** company register for Tabwick Pty Limited (the ABN register shows nothing; ASIC Connect is a JavaScript form).
- **OpenCorporates, KRS/CEIDG official forms, Handelsregister.**
- **Google Play** only in the US/English storefront.
- **Unindexed or very recent filings** (applications from the last few weeks).
- No figurative mark exists for Tabwick yet, so no image search was done.

## IP position

Stated per `references/legal.md`:

- **Screen result (2026-12-05):** no identical or one-letter neighbour in classes 9/36/42 was found in the sources reached. The hits are:
  - **Medium–low (use or pending, close spelling):** Tabwise (two unrelated store apps, one a bill splitter); TABWRIGHT (US class 42 application, restaurant POS, with TAB disclaimed); WICK (two pending US applications in money-adjacent software: THEWICK, INC trading software; Steak, LLC cash-flow SaaS).
  - **Low–medium (same category, shared descriptive TAB- only):** TABELLO (US reg. 8564531, expense splitting), TABBLE (US, allowed, expense splitting), TABS (US reg. 7289629), Tabby (BNPL fintech; plus four Tabby bill-splitter apps).
  - **Identical name, probably defunct:** Tabwick Pty Limited (AU AFS authorised-representative listing, no ABN).
  - Everything else found is low (dead, unrelated class, famous marks only as AIR WICK / JOHN WICK / WARWICK).
- The EU, PL and international registers were **not searched directly**. The agent does not call the name clear, available or safe; that is an attorney's verdict.
- **Trademark strength:** TABWICK as a whole is a coined word and should register. Its distinctiveness sits in the combination and in -WICK, not in TAB-. Expect a narrower scope against other TAB- names than a pure coinage would get.

**Comparison with Rimbli (for the owner):** Rimbli has a stronger pure coinage, but it carries a one-letter live neighbour (Rimbi, a group app active in PL) and a free `.com`. Tabwick has no near-identical neighbour, but a crowded descriptive root, a `.com` held by someone else, and taken `@tabwick` handles on Instagram and TikTok.

## Manual steps for the owner / attorney

- **M1. TMview** ([tmdn.org/tmview](https://www.tmdn.org/tmview/)), which covers EUIPO and UPRP. Run these as word-element searches with the offices EM, PL and WO selected (add GB and US for completeness), and Nice classes 9, 36 and 42:
  - `TABWICK` (search type: *Is*, then *Fuzzy* / phonetic);
  - `TABWI*` (Tabwise, Tabwik, Tabwig);
  - `TAB*WICK` and `*BWICK`;
  - `*WICK` (look for WICK, PICKWICK, SEDGWICK-type marks in 9/36/42 in the EU);
  - `TABB*` (Tabby, Tabble, Tabbi), filtered to 9/36;
  - `TAB` and `TABS` as exact terms, filtered to 9/36/42, to see whether any EU owner holds TAB alone for splitting or payment software;
  - Owner search: `Tabby FZ` / `Tabby Holding`.
  Note the filing date, classes and status of anything that starts with TABW- or ends in -WICK in 9/36/42.
- **M2. WIPO Global Brand Database** ([branddb.wipo.int](https://branddb.wipo.int)): Brand name `TABWICK` (Fuzzy), `TABWI*`, `TABBY` in Nice 9/36/42, designations EM and PL.
- **M3. UPRP** e-Wyszukiwarka ([ewyszukiwarka.pue.uprp.gov.pl](https://ewyszukiwarka.pue.uprp.gov.pl)): `TABWICK`, `TABWIK`, `TAB*` in classes 9/36/42, to catch Polish national marks that TMview may lag on.
- **M4. USPTO TSDR:** watch TABWRIGHT 50103753, WICK 50174935 (Steak, LLC) and WICK 99839506 (THEWICK, INC); confirm that TABELLO 8564531 and TABBLE 99779977 cover only what is listed above.
- **M5. Company registers:** ASIC Connect "Tabwick Pty" (status of AFS rep 269872); OpenCorporates `tabwick`; KRS and CEIDG `Tabwick`; Handelsregister `Tabwick`.
- **M6. Handles:** check `x.com/tabwick` while logged in. Decide on a handle pattern (`@tabwickapp` is free on Instagram, TikTok and GitHub; `@gettabwick` too). Reserve GitHub `tabwick` now, since it is free.
- **M7. Domains:** register `tabwick.app`, `tabwick.pl` and `tabwick.eu` now (this keeps the option open; it gives no trademark rights). Try a broker or Cloudflare-side contact for `tabwick.com`; if the holder will not sell, plan on `tabwick.app` as the main domain (the Rimbli plan had the `.com`).
- **M8. App stores on a device** (PL, DE, GB and US storefronts): search `Tabwick`, `Tabwik`, `Tabwise`, `Tabwich` on iPhone and Android, including the PL and DE Play stores.
- **M9. PL listening test** (already in `quick-screen-H.md`): confirm with 5–10 Polish speakers that "Tabwick" is read "TAB-vik" and that the declined forms ("Tabwicka", "Tabwickiem") are acceptable, or settle on not declining it in copy.
- **M10. Attorney.** Take this file to a trademark attorney before filing or launch. Ask specifically how much scope TABWICK would have against later TAB-W- names (for example Tabwise), given that TAB- is descriptive.

## Sources (fetched or queried, 2026-12-05)

- USPTO search backend `https://tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch` (JSON; queries listed in section 1)
- iTunes Search API `https://itunes.apple.com/search` and `/lookup` (section 5); Google Play search and details pages: [Tabwise (Play)](https://play.google.com/store/apps/details?id=com.ddj.angie1.tabwise), [Tabello](https://play.google.com/store/apps/details?id=com.lonehill.tabello), [Tabster](https://play.google.com/store/apps/details?id=ai.tabster.app), [Tabbi](https://play.google.com/store/apps/details?id=app.tabbi), [Tiqwick](https://play.google.com/store/apps/details?id=com.app.tiqwick.tiqwick); App Store: [Tabwise: Bills & Invoices](https://apps.apple.com/app/id6782749406), [Tab: Split Bills & Trip Costs](https://apps.apple.com/app/id6802440251), [Split with Tabby](https://apps.apple.com/app/id6818346427), [Tabby (Tabby FZ)](https://apps.apple.com/app/id1528022364)
- [search-afsl.com AFS authorised representatives, "T"](https://search-afsl.com/Australian%20Financial%20Services%20Authorised%20Representatives/dataset-7/name/T/); [ABN Lookup](https://abr.business.gov.au/Search/ResultsAll?SearchText=tabwick)
- [shadcn.io payment-method block](https://www.shadcn.io/blocks/solid/onboarding-payment-method); [The Tab Warwick on X](https://x.com/thetabwarwick)
- [Tadwick (Gazetteer)](https://gazetteer.org.uk/place/Tadwick,_Somerset_43666), [Tadwick House (Historic England)](https://historicengland.org.uk/listing/the-list/list-entry/1232618)
- [UK Companies House](https://find-and-update.company-information.service.gov.uk/search/companies?q=tabwick); UK IPO Trade Mark Journal (indexed pages via web search)
- `api.urbandictionary.com/v0/define` (tabwick, tab, wick, tabwik, tadwick); GitHub API; npm registry; Instagram and TikTok public profile pages
- whois: Verisign (.com/.net), PIR (.org), NASK (.pl), EURid (.eu), DENIC (.de), nic.io, .co; Google Registry RDAP (.app); `dig`
- `brand/legal/quick-screen-H.md`, `brand/legal/deep-screen-rimbli.md`, `brand/legal/screen.md`
