# Heisan deep name screen

**Overall risk: LOW, close to MEDIUM because the EU and German registers could not be searched directly.**

**Verdict.** No exact HEISAN mark, app or software business was found in any source the agent could reach on 2026-12-05. This includes a direct query of the USPTO search backend (40 word-mark queries, wildcards included), the App Store in six storefronts and Google Play. Every "Heisan" business found is a German, Austrian or Swiss heating and plumbing firm, where *HeiSan* is a trade short form for *Heizung-Sanitär*. Those firms trade in classes 11/37, not 9/42/36, and no mark of theirs appeared in any indexed source. The nearest registered marks are sound-alikes with weaker overlap: **HEYSAY** (a pending Madrid designation in the US from the Australian SecureCo, covering downloadable apps in class 9, payment verification in class 36 and SaaS in class 42; "HAY-say" against "HAY-san"), **HYSAN** (US class 9, hydraulics engineering software; sounds the same as the English reading "HIGH-san"), and the famous **HISENSE** (class 9 electronics; judged low–medium, see section 1). **Heise** (the German tech publisher) is a search and first-syllable neighbour in Germany, not a likely legal conflict. The weak spots are practical rather than legal: `heisan.com`, `.no`, `.de`, `.eu` and `.org` are all taken. German readers will see a plumber's abbreviation. The pronunciation is unstable: English speakers split between HAY-san and HIGH-san, and Poles between HEJ-san and HAJ-san. **Compared with Rimbli** (MEDIUM, close to HIGH because of the Rimbi app), Heisan has no live same-category conflict. Its residual risk sits in the unreached EU/DE registers and in the domain and brand weaknesses.

Step 7 of the logo-design process (`references/legal.md`), name part only. **Not legal advice.** This is an agent's desk screen of public sources. It documents what was found. It does not clear the name: a trademark attorney does that. Format follows `brand/legal/deep-screen-rimbli.md` and `brand/legal/screen.md`.

- **Date of all searches:** 2026-12-05.
- **Subject:** the word mark `Heisan` (from Norwegian *hei sann* / *heisann*, "hi there!"; Swedish *hejsan* = "hi!"), and its variants Heisann, Hejsan, Heysan, Haisan, Hisan, Hysan, Heisa, Heisen, Heison, Hesan, plus the phonetic neighbours Hisense, Heise and Hessian, and wildcards (`heisan*`, `*eisan`, `he?san`, `h?isan`, `hei?san`, `heysa*`, `hejsa*`, `heise*`, `hisa*n`).
- **Goods and services:** a free mobile app (iOS, Android) and web group preview for splitting shared expenses between friends. It does not move money (`brief.md`).
- **Nice classes screened:** **9** (downloadable software), **42** (SaaS, for the web preview), **36** (financial services; may be unnecessary because the app moves no money; the attorney decides).
- **Jurisdictions:** US (USPTO, directly); EU / DE / PL / NO (EUIPO, DPMA, UPRP, Patentstyret via TMview: indirect only); international (WIPO: indirect only).
- **No personal data** was used in any query. No files were uploaded.

## Method and reachability

| Source | What happened | Coverage |
|---|---|---|
| **USPTO Trademark Search** | Public search backend (`tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch`, JSON, no key; the same endpoint the search page calls). About 40 word-mark queries, wildcards included. | **Direct.** Word marks only; design codes not searched. |
| TMview (EUIPO + DPMA + UPRP + Patentstyret + other national offices) | One POST to the search API returned "Request Rejected" (WAF). Not retried. | Indirect (web search of DPMA and aggregator pages). Manual steps M1–M3. |
| EUIPO eSearch plus, DPMAregister | JavaScript applications. Web search for `"HEISAN" Marke DPMA OR EUIPO` returned no record. | Indirect. |
| Patentstyret (NO) search | The site answers (HTTP 200), but the search is a JavaScript application. Not queried. | Indirect (via TMview, which was blocked). Manual step M3. |
| WIPO Global Brand Database | Not attempted (CAPTCHA in the Rimbli run). Madrid IRs that designate the US show up in the USPTO data (for example, HEYSAY, serial 79458038). | Indirect. Manual step M4. |
| UPRP (Poland) e-Wyszukiwarka | Not attempted (JavaScript; covered by TMview). | Indirect only. Manual step M2. |
| Apple App Store | iTunes Search API, terms `heisan`, `heisann`, `hejsan`, `haisan`, `heysan`, `heisa`, `hessian`, `hisab` in us, gb, pl, de, no, se (not every term in every storefront; see section 5). Controls (`splitwise`, `heia`, `hisense`) returned results in pl and no, so the empty pl/de/no/se results for the Heisan variants are real zero results, not errors. Lookup API for two apps. | **Direct.** |
| Google Play | Public search pages (`hl=en&gl=us`) for `heisan`, `heisann`, `hejsan`, `haisan`, `hei sann`. | Direct (US/English storefront only). |
| Company registers | Web search only (Handelsregister, Firmenbuch, Swiss register and the aggregators northdata, online-handelsregister, implisense). | Indirect. Manual step M6. |
| Domains | Google Registry RDAP (`.app`), Verisign whois (`.com`, `.net`), PIR (`.org`), NASK (`.pl`), Norid (`.no`), DENIC (`.de`), EURid (`.eu`), nic.io, IIS (`.se`). Live sites fetched with curl. | Direct. |
| Social handles | GitHub REST API (direct). Instagram, X and TikTok answer HTTP 200 for any handle (JavaScript pages), and a request to Instagram's profile API was blocked by the agent's permission policy. | GitHub direct; others **not checked**. Manual step M8. |
| Urban Dictionary | Public JSON API `api.urbandictionary.com/v0/define`. | Direct. |

## 1. USPTO (direct, word marks)

Queries (2026-12-05, field `wordmark`): `heisan`, `heisan*`, `heisann`, `heisann*`, `heisanna`, `hejsan`, `hejsan*`, `hejsa`, `hejsa*`, `heijsan`, `heysan`, `heysann`, `heysa*`, `haysan`, `haisan`, `haisan*`, `hisan`, `hisa*n`, `hysan`, `hesan`, `heisa`, `heisa*`, `heisa?`, `heisen`, `heison`, `heizan`, `heissan`, `heisam`, `heigsan`, `heysun`, `heyho`, `heia`, `heia*`, `hei?san`, `h?isan`, `he?san`, `*eisan`, `hey san`, `hei san`, `hessian`, `heise`, `heise*`, `hisense`, `hisab`.

**HEISAN, HEISANN, HEISA, HAISAN, HAYSAN, HEIZAN, HEISSAN: zero records (live or dead).** Hits:

| Mark | Serial / Reg. | Owner | Class: goods | Status | Similarity |
|---|---|---|---|---|---|
| **HEYSAY** | 79458038 (Madrid designation; IR number not shown) | SecureCo Pty Ltd (AU) | **9**: downloadable apps, cloud software, chatbots; **36**: payment verification, secure financial transactions; **42**: SaaS, AIaaS; also 35, 38 | **Pending** (status 640, filed 2026-03-26) | **Medium–low.** The strongest registered-mark hit. "HAY-say" against "HAY-san": same first syllable and rhythm, different final consonant. It covers all three target classes, but the goods are B2B contact-centre and payment-security software. As a Madrid IR it probably designates other territories, and possibly the EU (check in M4). |
| **HYSAN** | 77030889 / **3305409** | Hydrasoft Corporation (IL) | **9**: software for designing and analysing hydraulic systems | **Registered**, live | **Low–medium.** Sounds the same as the English reading "HIGH-san" and is in the same class (software), but the goods are a narrow engineering niche, and the spelling differs (Y, no E). |
| HYSAN | 85832034 / 4523009; 78583888 / 3156475 | Habasit AG (CH); Hysan Pharmaceutical (HK) | 7 (conveyor belts); 5 (medicated oil) | Registered | Low. Unrelated classes. |
| **HISENSE** (several) | 76163623 / **2911919**; 79201872 / 5608975; 88409260 / 6081437; 79362464 / 7191648 | Hisense Co., Ltd. / Hisense Electronic Industry Holding (CN) | **9**: telephones, mobile phones, TVs, audio/video equipment; 7, 10, 11, 37 | Registered, live | **Low–medium.** A famous mark with a reputation, so in the EU it gets wider protection (Art. 8(5) EUTMR) even for dissimilar goods. However, HI-SENSE reads as "hi" + the English word *sense*, and HEISAN ends in *-san*. They share only H-(E)I-S, the endings differ, and the lengths differ (7 against 6 letters). The aural overlap ("HIGH-sense" against "HIGH-san") is limited to the first syllable. No Hisense mark for an expense or finance app was seen. In the agent's view this is unlikely to found a successful opposition, but Hisense is a well-resourced opponent, so the attorney should look at its EU class 9 coverage (M1). |
| HISAN | 99106355 / 8029823 | HISAN (Tianjin) Co., Ltd (CN) | 6: metal goods | Registered 2025 | Low. Unrelated class. |
| HEISE | 73013756 / 1041198 | Dresser Industries (US) | 9: measuring instruments (gauges) | Registered | Low. Not Heise Medien. Heise Medien's own US marks were not found (the Justia owner page returned 403). |
| HEISE LED / HEISE TRAILER LIGHTING | 86344034 / 4725446; 88450544 / 6257762 | Metra Electronics (FL) | 11: lighting | Registered | Low. |
| HEISEN… / HEISENBERG (about 59 `heise*` records) | e.g. HEISENBERG II, reg. 5053895 (42, healthcare software) | various | mostly 11, 30, 32, 34; a few 9/42 | mixed | Low. *Heisenberg* is a distinct, longer word. |
| HESSIAN ROBOTICS | 99335807 | Kinovo AI Inc. (DE) | 7, 9, 42: robotics | Pending | Low. *Hessian* reads "HESH-un" in English, a different sound. Other HESSIAN marks are dead. |
| HEYSUN | 90170039 / 6360714; 87297735 / 5256255 | individuals and companies (CN) | 11; 18 | Registered | Low. Unrelated classes. |
| H HERSAN HI-TECH IN PLASTICS; HENSAN; HELSAN | 7135591; 7337534; 6746040 | various | 9/19 (plastics); 12; 28 | Registered | Low. |
| Dead: **HEYSAN!** (77151959 / 3368105, class 38, instant messaging, Heysan Inc., cancelled), **HEJSANG** (86762188 / 4951020, class 9 hardware, cancelled), HISAN (class 9, 1981, cancelled), HYSAN (class 9 hydraulic software, 1986, cancelled), HEISON (class 17, cancelled), HESSIAN (class 9/41, cancelled) | — | — | — | Dead | Low. Listed for completeness. HEYSAN! shows the "hey" + "san" idea was once used for a messaging service. |

## 2. EUIPO / TMview / DPMA / UPRP / Patentstyret (EU, Germany, Poland, Norway)

**Not reachable directly** (TMview WAF rejection; EUIPO, DPMA and Patentstyret searches are JavaScript applications). Web searches (2026-12-05): `"HEISAN" Marke DPMA OR EUIPO OR "trade mark" Klasse 9 OR 42`, `"Heisan" app OR trademark OR Marke OR startup`, `"HeiSan" Heizung Sanitär GmbH`, `"Heisan" Großbottwar OR "Heisan GmbH" OR "HeiSan GmbH" Handelsregister`.

- No EU, German, Polish or Norwegian record for HEISAN or HEISANN appeared in the indexed results. The nearest names in aggregators are HEISON (US, cancelled), HEISOU (US, registered) and HEIS (India, class 42). They are low risk.
- **German HeiSan businesses and marks.** The question is whether one of them holds a mark in classes 9, 42 or 36. None was found in any indexed source. The businesses are heating and plumbing trades (see section 4). A trade firm normally protects its name, if at all, in classes 11/37 or as a company name (*Unternehmenskennzeichen*, § 5 MarkenG). A company name like that is protected only in its own trade and region, which does not reach a nationwide app. A class 9/42 filing by such a firm (for example, for a customer-service app) cannot be ruled out without DPMAregister. **Manual step M1.**
- **Hisense and Heise in the EU.** Hisense certainly holds EU marks in class 9. Heise Medien GmbH & Co. KG very probably holds German/EU marks for *heise* (online publishing, apps, events; classes 9/16/35/41/42 likely). Neither register could be opened. M1.

## 3. WIPO Global Brand Database

**Not queried directly.** Indirect coverage: Madrid IRs that designate the US appear in the USPTO data above (HEYSAY, serial 79458038; several HISENSE IRs). No IR for HEISAN or HEISANN was seen there. Manual step M4.

## 4. Web, company registers

| Name | Owner | Category | Jurisdiction | Link | Similarity |
|---|---|---|---|---|---|
| **Heisan Markus Mühleisen** | sole trader, Großbottwar-Winzerhausen (Baden-Württemberg) | heating and plumbing trade; holds `heisan.com` since 2001; site "Wir überarbeiten unseren Internetauftritt" | DE | [heisan.com](https://heisan.com) | **Low** (legal): unrelated trade, local. **Practical:** owns the `.com`. |
| Heisan GmbH | Pulheim (Amtsgericht Köln HRB 40994; capital EUR 170,000; last change 2015 per aggregator) | not stated, probably heating and plumbing | DE | [online-handelsregister](https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/40994/Heisan) | Low. Status taken from an aggregator. |
| HEISAN GmbH | Groß Pankow | trade (customer service, renovation, ventilation systems) | DE | [implisense](https://implisense.com/en/companies/heisan-gmbh-gross-pankow-DECFST9ZR534) | Low. |
| HeiSan VertriebsGmbH | Klagenfurt (FN 105318 f) | sales company (heating and plumbing, probably) | AT | [KSV](https://www.ksv.at/en/business_search/detail/at-387846-heisan-vertriebsgmbh), [EVI](https://www.evi.gv.at/f/105318f) | Low. |
| Hei-San GmbH | Oeschgen (CHE-109.294.073) | heating and plumbing | CH | [onlineinfo.ch](https://onlineinfo.ch/firma/hei-san-gmbh---che-109-294-073/pdf) | Low. |
| Hei-Sa GmbH & Co. KG; Hei-Sa Plan GmbH | Dortmund; Estenfeld | heating, plumbing, ventilation; building-services planning | DE | [11880](https://www.11880.com/B27085510), [implisense](https://implisense.com/en/companies/hei-sa-plan-gmbh-estenfeld-DEUPBVC9II88) | Low. These confirm that *HeiSan* / *Hei-Sa* is a stock short form in the trade, which is good for distinctiveness in software (nobody owns it there) but makes German search results noisy. |
| heisan.no | Lars Arne Klungland / "iHeis AS" | personal hobby site (a timesheet page and radio links) | NO | [heisan.no](https://heisan.no) | Low. Probably a pun on *heis* (lift); takes the `.no`. |
| Heise Medien / heise online | Heise Gruppe GmbH & Co. KG (Hannover) | the leading German IT publisher (c't, iX, Make, heise online), with apps | DE | App Store "Make-Magazin" (id521645889) | **Low–medium (search and perception, DE only).** A German reads *Heisan* as "HAI-zan", with the same first syllable as *heise* ("HAI-ze"), and the audiences overlap (tech-savvy Germans). In the App Store, a `heisan` search already returns Heise's Make-Magazin. A legal conflict is unlikely because the ending differs and the goods differ (publishing against an expense app), but it is a perception point for the German market. |
| GitHub "heisan-edu" (黑伞造物) | Chinese maker-education project | particle kits | CN | [GitHub](https://github.com/heisan-edu/heisan) | Low. Shows the Chinese reading *hēi sǎn* = "black umbrella". |
| Category context | Splitwise, Tricount, Settle Up, Heypenny, **Hisab – Split Bills & Settle Up** | expense splitting | — | [Hisab](https://apps.apple.com/us/app/id6761650885) | No category app named Heisan. **Hisab** (Urdu/Arabic/Persian for "account, reckoning") is a crowded generic word in South-Asian finance apps (at least 7 apps named Hisab). One of them, from OSHI B2B India, released 2026-04 with 0 ratings, is a bill splitter. "HEE-sab" against "HAY-san": low. |

## 5. App stores

### Apple App Store (iTunes Search API, 2026-12-05)

Completed queries: `heisan`, `heisann`, `hejsan` in us/gb/pl/de/no/se; `haisan`, `heysan`, `heisa`, `hessian` in us/pl/no; `hisab` in us/pl. Lookup by ID: 6761650885 (Hisab), 6478797377 (Heypenny).

- **No app named Heisan, Heisann, Hejsan or Heysan in any storefront.** The pl, de, no and se storefronts returned 0 results for every Heisan variant (the controls returned results there). The us and gb storefronts return fuzzy matches only: HILANET, Hebs, **Make-Magazin (Heise Medien)**, Heineken Hospitality, Helius Network, Heizungskontrolle, and Icelandic and Norwegian news apps for `heisann`.
- `hessian`: "Nuvo: Fitness Nutrition Coach" by **Hessian Inc.** (released 2026-09). Low: different name on the store and a different category.

### Google Play (web search pages, US storefront, 2026-12-05)

Queries: `heisan`, `heisann`, `hejsan`, `haisan`, `hei sann`. **No app named Heisan or Heisann.** Nearest names: HeiaHeia (Finnish fitness and social app), "Hei (Scala)", HEI Network, HeeSay (LGBTQ+ community), Heynay (HOA app), **Hey Benson® – Group Planner** (a group-planning app, but its name is unrelated), Hej Svenska / !hej (language apps). All low.

### App hits (both stores)

| Name | Owner | Category | Store | Similarity |
|---|---|---|---|---|
| hejsan — your movement journal | unknown | movement / fitness journal; `hejsan.app` registered 2026-05-11, live landing page | none found in either store | **Low–medium.** "HEJ-san" is the Swedish form of the same greeting, and a Polish reader of Heisan says it the same way. Different category, and no store listing or mark was found. Watch it. |
| HeiaHeia | HeiaHeia Oy (FI) | fitness / social cheering | Google Play | Low. Same "cheering" Nordic interjection family, different name. |
| Make-Magazin | Heise Medien | News | App Store (us/gb) | Low–medium (DE perception; see section 4). |
| Hisab – Split Bills & Settle Up | OSHI B2B India Pvt Ltd | Productivity (expense splitting) | App Store (us, pl) | Low. Different word, crowded generic. |

## 6. Domains (whois / RDAP, 2026-12-05)

| Domain | Status | Note |
|---|---|---|
| **heisan.app** | **Not registered** (Google Registry RDAP 404; control `kwit.app` = 200) | |
| getheisan.app, heisann.app, heisanapp.app | Not registered | |
| hejsan.app | **Registered** 2026-05-11; live ("your movement journal") | Neighbour; see section 5. |
| **heisan.com** | **Registered** 2001-07-11 (IONOS), expires 2027-07-11; live: Heisan Markus Mühleisen, heating and plumbing, Großbottwar | Active business; unlikely to sell cheaply. |
| heisann.com | Registered 2025-10-13 (Namecheap), **expired 2026-10-13** per registry date, no content | It may drop soon. Watch it. |
| getheisan.com, heisanapp.com | **Not registered** | Fallback `.com` options. |
| heisan.net | Not registered | |
| heisan.org | Registered 2014-02-10 (Dreamscape); page shows only an ad-network notice | |
| **heisan.pl** | **Not registered** (NASK: "No information available") | |
| **heisan.no** | **Registered** 2016-02-22; personal site (Lars Arne Klungland / iHeis AS) | |
| heisann.no | Registered 2021-10-12; Domeneshop "has expired" page | It may drop. Norid requires a Norwegian organisation number for most registrations. |
| heisan.de | Registered (DENIC "connect", changed 2026-10-17); parked at Nameshift (for sale) | It can probably be bought. |
| heisan.eu | Registered (netcup GmbH) | |
| heisan.io | Not registered | |
| heisan.se | Not registered | |

## 7. Social handles (2026-12-05)

| Handle | Status |
|---|---|
| GitHub `heisan` | **Taken** (personal account created 2015, 2 public repos) |
| GitHub `heisann` | Taken |
| GitHub `heisanapp` | **Free** (API 404) |
| Instagram `@heisan`, X `@heisan`, TikTok `@heisan` | **Not checked**: the pages return HTTP 200 for any handle, and the profile API probe was not permitted. M8. |

## 8. Linguistic notes

- **Pronunciation (the main brand weakness).**
  - **English:** split. *ei* reads "eye" in *heist*, *Heineken*, *Heisenberg*, and "ay" in *reign*, *veil*. Expect most English speakers to say **"HIGH-san"**, and a minority to say "HAY-san". The *-san* ending will be heard as the Japanese honorific (*-san*, "Mr./Ms."), which is friendly and harmless. "HIGH-san" sounds the same as HYSAN (the US class 9 hydraulics mark above) and shares its first syllable with HISENSE.
  - **Polish:** also split, and the quick screen's "HEJ-san, same as NO" is too optimistic. Polish spelling has no native *ei* diphthong. Words borrowed from German are read with "aj" (*Heine* = "Hajne", *Einstein* = "Ajnsztajn", *Heineken* = "Hajneken"), so many Poles will say **"HAJ-san"**. Others will read it letter by letter as "HEJ-san" (Polish *hej* = "hey"). "HAJ-san" brings to mind *hajs*, the Polish slang word for "cash, dough". That is a mildly funny, even fitting echo for a money-splitting app, not an offensive one. The stress falls on the first syllable in both readings.
  - **German:** "HAI-zan" (voiced *s* before a vowel). It is read at once as the trade short form *HeiSan* (Heizung-Sanitär) or as *heise* + *an*.
  - **Norwegian:** "HÆI-san"; *hei sann* / *heisann* is an everyday greeting ("hi there", also "whoops/upsy-daisy" when something nearly falls). The single-*n* spelling *Heisan* looks like a playful or careless spelling of it. Norwegians may also briefly see *heis* (lift).
  - **Swedish:** read as *hejsan* ("hi!"), the standard friendly greeting, with a non-Swedish spelling.
  - **Danish:** close to *hejsa* ("hi!"); same positive sense.
- **Meanings.**
  - **EN:** not a word. No Urban Dictionary entry for "heisan" or "heisann" (the nearest results are Heisenberg/Breaking Bad entries). "hejsan" has one low-voted crude joke entry ("hai! … may I sleep with your sister?"). This is a negligible risk.
  - **PL:** no meaning. The *hajs* echo is described above. **Case forms:** Heisan, Heisana (gen./acc.), Heisanowi, Heisanem, (w) Heisanie, plural Heisany. None of them makes a Polish word or vulgarism. *Heisanie* contains *sanie* ("sleigh"), which is harmless. The river *San* and the honorific *-san* are neutral.
  - **DE:** *HeiSan* = Heizung-Sanitär (trade jargon, very common in company names). *heisa* / *heißa* = an old "hooray!" interjection. *heiß an* ("hot on") is a distant, harmless fragment. No negative meaning.
  - **NO/SV/DA:** "hi there!" or "hi!", entirely positive. NO *heis* = lift is neutral.
  - **Other:** Chinese *hēi sǎn* 黑伞 = "black umbrella" (neutral). In Japanese, "Hei-san" reads as "Mr./Ms. Hei". No negative meaning found.
- **Hessian** ("HESH-un": a German from Hesse, or burlap cloth; also the 18th-century mercenaries) is a different sound and spelling. Low.
- **Meaning fit.** A greeting carries "friendly, not childish" well. It says nothing about money or fairness. For Scandinavians it is an instantly understood, warm word. For everyone else it is a coinage with an unstable reading.

## 9. What was NOT checked

- **EUIPO, TMview (including DPMA, UPRP and Patentstyret) and WIPO registers directly:** blocked (WAF, JavaScript, CAPTCHA). Only indexed mirrors were seen. **German class 9/42/36 filings by HeiSan trade firms, Hisense's EU class 9 scope, Heise Medien's marks and whether HEYSAY designates the EU are all unverified.**
- **USPTO design codes** and pseudo-mark matching beyond the listed patterns.
- **Google Play** only in the US/English storefront, not in PL, DE or NO.
- **Instagram, X and TikTok handles.**
- **Official company registers** (Handelsregister, KRS/CEIDG, Brønnøysund): web search and aggregators only. No Polish or Norwegian Heisan company was found in web results, but the official registers were not queried.
- **Unindexed or very recent filings.**

## IP position

Stated per `references/legal.md`:

- **Screen result (2026-12-05):** no identical or near-identical mark or app in the target classes was found in the sources reached. Hits by level:
  - **Medium–low (registered or pending, target classes):** HEYSAY (US 79458038, pending Madrid designation, classes 9/36/42), HYSAN (US reg. 3305409, class 9 hydraulic software), HISENSE (famous, class 9 electronics).
  - **Low–medium (use or perception):** Heise Medien (DE tech publisher, first-syllable neighbour), the hejsan.app movement journal, the German/Austrian/Swiss HeiSan trade firms (who own the obvious domains, not, as far as seen, software marks).
  - Everything else is low (dead marks, unrelated classes, the generic word *Hisab*).
- The EU, DE, PL, NO and international registers were **not searched directly**. The agent does not call the name clear, available or safe; that is an attorney's verdict.
- **Distinctiveness:** for software, HEISAN is a foreign-language greeting with no descriptive meaning for expense splitting. It should register on absolute grounds in the EU. One caveat: in Scandinavia it is a common greeting, which weakens its distinctiveness there but does not bar registration in classes 9/42.

**Compared with Rimbli:** Heisan has no live, same-category, one-letter-away conflict like Rimbi. It is weaker on domains (no `.com`, `.no`, `.de` or `.eu`; only `.app`, `.pl`, `.io`, `.se`, `.net` free), on pronunciation (two readings in both EN and PL), and on German connotation (a plumbing abbreviation).

## Manual steps for the owner / attorney

- **M1. TMview** ([tmdn.org/tmview](https://www.tmdn.org/tmview)), territories EU, DE, PL, NO, SE, DK, AT, CH, WIPO; Nice classes 9, 36, 42; trade mark status "Filed + Registered":
  - Word `HEISAN` (exact), then `HEISAN*`, `HEISANN`, `HEI SAN*`, `HEI-SAN*`, `HEJSAN*`, `HEYSAN*`, `HAISAN*`, `HYSAN`, `HEISA`.
  - Similar-name search ("Phonetic" / "Similar") for `HEISAN`.
  - `HISENSE` in class 9 at EUIPO: note how broad its "software / apps" wording is.
  - `HEISE` (owner "Heise") at DPMA and EUIPO: check its classes 9/42.
- **M2. DPMAregister** ([register.dpma.de](https://register.dpma.de), "Marken > Einsteiger-Recherche"): `HeiSan`, `Hei-San`, `Heisan*`, any class. This checks whether any German HeiSan firm registered its name in classes 9/42/36. **UPRP** e-Wyszukiwarka: `HEISAN`, `HEJSAN`.
- **M3. Patentstyret** ([search.patentstyret.no](https://search.patentstyret.no)): `heisan`, `heisann`, `hei sann`, classes 9/36/42. This matters because the word is native Norwegian.
- **M4. WIPO Global Brand Database:** `HEISAN`, `HEYSAY` (holder SecureCo Pty Ltd): open the IR behind US serial 79458038 and check whether it designates the EU or PL.
- **M5. USPTO TSDR:** watch HEYSAY 79458038 (pending).
- **M6. Company registers:** Handelsregister (`Heisan`), KRS/CEIDG (`Heisan`), Brønnøysund (`Heisan`, `Heisann`). Confirm that no software company uses the name.
- **M7. App stores on device:** search `Heisan`, `Heisann`, `Hejsan` in the PL, DE, NO and GB storefronts on iPhone and Android (Google Play was checked only in the US).
- **M8. Handles and domains:** check `@heisan` / `@heisanapp` on Instagram, X and TikTok by hand. Register `heisan.app`, `getheisan.app`, `heisan.pl`, `getheisan.com`, `heisan.io` now if Heisan stays in the running. Watch `heisann.com` (expired 2026-10-13) and consider buying the parked `heisan.de` (Nameshift). Registration does not give trademark rights.
- **M9. Reading test:** ask 5 Polish and 5 English speakers to read "Heisan" aloud, cold. If most say HAJ-san / HIGH-san, decide whether that is acceptable or whether the spelling should change (Heisann, Hejsan) before the attorney search.
- **M10. Attorney:** take this file to a trademark attorney for full clearance (EU, PL, NO, UK, US, WIPO; classes 9, 42, and 36 if kept) before any rename work ships.

## Sources (fetched or queried, 2026-12-05)

- USPTO search backend `https://tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch` (JSON; word-mark queries listed in section 1)
- iTunes Search API `https://itunes.apple.com/search` and `/lookup` (terms and storefronts in section 5); Google Play search pages
- [heisan.com](https://heisan.com), [heisan.no](https://heisan.no), [hejsan.app](https://hejsan.app), heisan.de (Nameshift parking), heisann.no (Domeneshop expired page)
- [Heisan GmbH, Köln HRB 40994](https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/40994/Heisan), [HEISAN GmbH Groß Pankow](https://implisense.com/en/companies/heisan-gmbh-gross-pankow-DECFST9ZR534), [HeiSan VertriebsGmbH](https://www.ksv.at/en/business_search/detail/at-387846-heisan-vertriebsgmbh), [Hei-San GmbH CH](https://onlineinfo.ch/firma/hei-san-gmbh---che-109-294-073/pdf), [Hei-Sa GmbH & Co. KG](https://www.11880.com/B27085510), [Hei-Sa Plan GmbH](https://implisense.com/en/companies/hei-sa-plan-gmbh-estenfeld-DEUPBVC9II88)
- [Hisab – Split Bills & Settle Up](https://apps.apple.com/us/app/id6761650885), [Heypenny](https://apps.apple.com/app/id6478797377)
- GitHub REST API (`/users/heisan`, `/users/heisann`, `/users/heisanapp`, repository search), [heisan-edu/heisan](https://github.com/heisan-edu/heisan)
- `api.urbandictionary.com/v0/define` (heisan, heisann, hejsan, haisan, hisan)
- whois: Verisign (.com/.net), PIR (.org), NASK (.pl), Norid (.no), DENIC (.de), EURid (.eu), nic.io, IIS (.se); Google Registry RDAP (.app)
- `brand/legal/quick-screen-I.md`, `brand/legal/deep-screen-rimbli.md`, `brand/legal/screen.md`
