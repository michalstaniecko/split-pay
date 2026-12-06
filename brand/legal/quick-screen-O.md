# Quick screen O: the plainly descriptive route ("Bill Splitter")

Fast filter, not clearance, and not legal advice. Every item was checked on **2026-12-06**. The owner is considering a plainly descriptive name, **"Bill Splitter"** (PL *podzielnik rachunku*), or something close to it. This round asks three things. Is the pure descriptive name viable? Which variants with a twist survive? Does a hybrid (distinctive brand plus descriptive subtitle) get the search benefit without the legal weakness? Round N, run in parallel, covers names derived from iHumbak.

## Method

- **App Store:** iTunes Search API (`entity=software`, `limit=200`), storefronts `us`, `pl` and `gb`. The four descriptive terms gave 971 unique apps across the three storefronts. Titles were matched by regex.
- **Google Play:** public search page (`play.google.com/store/search?q=…&c=apps`, `hl=en`, `gl=US`), titles read. Play shows at most about 30 results per query.
- **USPTO:** queried **directly** through the public search backend (`tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch`, JSON). Word marks, live and dead, with the `disclaimer`, `registrationType` and `supplementalRegistrationDate` fields read. Queries: `*splitter*`, `splitter*`, `bill AND split*`, `billsplit*`, `splitbill*`, `split AND it`, live `split*` in class 9, plus exact and fuzzy (`~1`/`~2`) queries for each survivor. TMview, EUIPO, UPRP and WIPO were **not** checked.
- **Domains:** Google Registry RDAP for `.app` (404 = unregistered), Verisign whois for `.com`, NASK whois for `.pl`. Premium pricing was not checked.
- **Web:** web search for the two Greek-root survivors. Meaning in EN, PL (with case forms), DE and NO was checked from knowledge.
- **ASO facts:** Apple's product-page documentation (developer.apple.com/app-store/product-page). Ranking weights come from third-party ASO sources, because Apple does not publish them.

## 1. The pure descriptive name

### Store crowding

| Term | App Store (us+pl+gb, unique titles) | Google Play (US, first page) |
|---|---|---|
| "Bill Splitter" | **129** titles contain it. **26** *start* with it: "Bill Splitter: SplitMyExpenses", "Bill Splitter - QuickSplit Pro", "Bill Splitter+", "Bill Splitter - Split & Settle", "Bill Splitter for Receipts", "Bill Splitter and Divide"… | All ~30 results are splitters. Several are called exactly *Bill Splitter: …* (SplitMyExpenses, SplitHappens, Whoate, Split Expenses, Scan & Split), plus "Simple Bill Splitter" |
| "Split Bill(s)" / "SplitBill" | **156** contain it; **27** start with it: "SplitBill – Split expenses", "Split Bill App", "Split Bill: Share Group Costs", "Split Bills With Friends"… | "Split Bill", "Split Bills", "Split Bill – Scansplit", "Split Bill - Simple and Fast"… |
| "Bill Split" | **56** (excluding "splitter"); **13** start with it: "BillSplit: Split Bills & Tabs", "Bill Split: Split the Bill", "Bill Split Pro Calculator"… | "BillSplit: Split Bills & Tabs" and the same incumbents |
| "Splitter" | **10** start with it, three of them splitters ("Splitter: Split the Bill", "Splitter - Shared Expenses", "Splitter: Split Calculator"). The rest are vocal removers and video, photo or PDF splitters | Dominated by vocal-remover and video-splitter apps; "Splitter – Split Bills Easily" is among them |
| "podzielnik rachunku" | 0 | 0 relevant |

The incumbents (Splitwise, Splid, tricount, Splitty, SplitIt) already hold the top results for every one of these terms. A new app named "Bill Splitter" would be the 27th app with that title and would rank behind all of them.

### Registrability (USPTO, queried directly)

The USPTO record shows the pattern clearly: in this category, "split" and "bill" are disclaimed or pushed to the Supplemental Register.

| Mark | Serial / Reg. | Goods | Outcome |
|---|---|---|---|
| SPLIT THE BILL | 86351400 / Reg. 5195965 | cl. 42, cost-allocation software | Registered only with **"SPLIT THE BILL" disclaimed** (the stylisation carried it); cancelled under §8 |
| SPLIT THE BILL | 99306052 (2025) | cl. 42, SaaS for tracking and calculating split costs | Disclaimer **"SPLIT" and "BILL"** required; abandoned |
| SPLITBILL / SPLITBILL IT'S WHAT FRIENDS DO | 88482937 / 88483294 | cl. 9, mobile money-transfer app | Disclaimer **"SPLIT BILL"** required; both abandoned |
| JUST SPLIT THE BILL | 77718528 | cl. 36 | Disclaimer "SPLIT" and "BILL"; abandoned |
| STB SPLIT THE BILL | 97299756 | cl. 36 | Disclaimer **"SPLIT THE BILL"**; abandoned |
| SPLIT $ EZ SPLIT BILLS WITH EASE | Reg. 6418253 | cl. 9, bill-splitting app | Registered, with **"SPLIT" and "SPLIT BILLS WITH EASE" disclaimed** |
| SIMPLE SPLIT | Reg. 7146566 | cl. 9/42, expense tracking | Registered, with "SPLIT" disclaimed |
| **SPLITTERBOT** | Reg. 8339540 | cl. 9/42, "mobile application for helping people split group receipts" | **Supplemental Register** (2026-06-01), i.e. treated as merely descriptive even with "-bot" added |
| **SPLITR** | 98919106 | cl. 9, audio software | Disclaimer **"SPLITTER"** required: the examiner treated the misspelling as the descriptive word |
| SPLIT IT WITH PAYPAL | 88024266 | cl. 36 | Even PayPal had to disclaim "SPLIT IT" |
| BILLSPLITTER | 78381294 (2004) | cl. 36 | The only BILLSPLITTER filing ever; abandoned. No "BILL SPLITTER" word mark exists, live or dead |

Under EU law, Art. 7(1)(c) EUTMR, a sign describing the kind or purpose of the goods is refused, and the EUIPO treats plain-English compounds such as "BILLSPLITTER" the same way. UPRP would treat *Podzielnik rachunku* the same way in Poland. A pure descriptive name could therefore be protected only as a logo (figurative mark), and only for its graphic part. Anyone else can use the words, including in the App Store.

### Domains

`billsplitter.app`, `splitbill.app`, `billsplit.app`, `splitter.app`, `splitr.app`, `spliter.app` and `splittr.app` are **all registered**, and every matching `.com` is registered too. `podzielnik.pl` and `dzielnik.pl` are registered (`podzielnik.pl` is a placeholder WordPress site).

**Verdict:** not viable. There is no ownable mark, the name is the 27th or later of its kind in the stores, every useful domain is gone, and the plain words already rank for the incumbents.

## 2. Variants with a twist

### Generated and cut on domains (55 checked)

| Group | `.app` registered (cut) | `.app` free |
|---|---|---|
| Misspellings and stylised forms | Billsplitter, Splitbill, Billsplit, Splitter, Splitr, Spliter, Splittr, Billsy, Billo, Bilio, Splitto, Splitly, Billero, Billzy, Splittly | **Bilsplit** (.com taken), **Bilsplitr** (.com free), **Billsplitr** (.com taken), **Splittero** (.com free), **Splitero** (.com taken) |
| Polish-flavoured | Rachi | **Podzielnik** (.com free, .pl taken), **Dzielnik** (.com taken), **Dzielniq** (.com free), **Rachunek** (.com taken), **Rachuno** (.com and .pl free), **Rachunio** (.com free), **Rachunko** (.com free), **Podzielka** (.com free), **Dzielko** (.com free), **Podzielo** (.com free), **Dzielo** (.com taken) |
| Latin / Greek roots | Divido, Divvo, Dividr, Partio, Quotly, Quotio, Aliquo, Aliquot, Prorata, Meros | **Dividio**, **Dividly**, **Partito**, **Ratly**, **Merizo**, **Moiro**, **Isoly**, **Dasmo** (all .com taken) |
| -er / -ly / -o / -ster endings | Halvo | **Tallyer**, **Billster**, **Splitster** (all .com taken) |

Cut on sight, despite a free `.app`: Bilsplit, Billsplitr and Splitero (no conflict filed, but USPTO treats a misspelling as the word itself; see SPLITR); Dzielniq (unreadable `q`); Rachunek (the plain dictionary word); Rachunio and Rachunko (diminutives that read as baby talk); Podzielka and Dzielko (PL *dziełko*, "little work"); Dzielo (PL *dzieło*, "work of art"); Partito (Italian for a political party); Ratly ("rat"); Dasmo (Greek *dasmos* means tribute or tax); Tallyer (unpronounceable); Billster and Splitster (`split-`/`bill-` crowding; see quick-screen M).

### Screened survivors

| Name | Idea | Reading EN / PL (DE, NO) | .app / .com | App Store / Play | USPTO (direct) | Risk | Distinctiveness |
|---|---|---|---|---|---|---|---|
| **Merizo** | Greek *μερίζω* (merízo), "I divide, I share out" | meh-REE-zo / "me-RI-zo"; DE and NO: no meaning. Also a village in Guam. Echoes *merit* and *Merino*. PL case forms (Merizo, Merizy?) are unproblematic | free (`getmerizo.app` free) / taken (redirects to "Shopcentric", likely parked) | 0 hits us/pl/gb; Play: none | MERIZO: 0. `~1`: MORIZO (Toyota, cl. 12), MERICO (live, cl. 42 HR SaaS), MERINO (various). Nothing in finance | **LOW** | **High** (suggestive only to Greek speakers) |
| **Rachuno** | PL *rachunek* (bill) + `-o` | PL "ra-HU-no"; EN "ra-CHOO-no" (the `ch` splits); sounds Italian or Spanish. DE and NO: none. Declines like a neuter, e.g. "w Rachuno" with no change; no bad form | free / free; `.pl` free | 0 hits; Play: 0 | RACHUNO, `rachun*`: 0. `~2`: RECHANO (cl. 21), nothing relevant | **LOW** | **Medium–high** (PL users hear "bill"; others hear nothing) |
| **Podzielnik** | PL "divider/allocator"; *podzielnik kosztów ciepła* is the heat-cost allocator on Polish radiators | PL: a real word, regular declension (podzielnika, podzielniku, podzielniki). Its everyday sense is the utility-bill device: dull, slightly bureaucratic. EN: unpronounceable ("pod-zee-EL-nik") | free / free; `.pl` taken (placeholder) | 0 hits; Play: 0 | `podziel*`: 0. `~2`: PODBIELNIAK (dead, cl. 9) | **LOW** conflicts, but **descriptive in Poland** (likely UPRP refusal) | **Low in PL**, high abroad, but meaningless and unsayable abroad |
| Moiro | Greek *moira*, "share, portion" (also Fate) | MOY-ro / "moj-ro"; reads close to **Miro** | free / taken | 0 exact hits; Play results are dominated by Miro | MOIRO: only MOIRO BRAIDS (cl. 26). `~1`: **MIRO** (RealtimeBoard, live cl. 9/42, a large software brand) | **MEDIUM** (one letter from MIRO) | High |
| Podzielo | *podziel* ("split!") + `-o` | PL: reads as a broken verb form ("podzieli"/"podzieło"), sounds odd; EN: unsayable | free / free | 0 hits | `~1`: 0 | **LOW** conflict, poor name | Medium |
| Isoly | *iso-* (equal) + `-ly` | EN "EYE-so-lee", heard as **isolate / isolation**: wrong for a friends app | free / taken | 0 hits | ISOLY: dead (cl. 8). `~1`: ISOFY (cl. 42), ISOLO (cl. 9) | **MEDIUM** (meaning) | Medium |
| Bilsplitr | "bill splitter", stylised | Reads as "bill splitter" | free / free | 0 exact hits, but the whole category is "bill splitter" | 0 hits, but SPLITR had to disclaim "SPLITTER", so this would face a descriptiveness refusal | **HIGH** (unregistrable) | **Nil** |
| Splittero | splitter + `-o` | SPLIT-er-oh | free / free | **Splitteroo: Vocal Remover** (one letter); Play: **Spliteo: Split Expenses**, **Splito** (two apps) | **SPLITERO**, registered twice in cl. 36 (Splitero Inc., home-equity finance) | **HIGH** | Low |
| Dividly | divide + `-ly` | di-VIDE-lee | free / taken | Play: **"Divide - Bill Splitting App"** and **"Divid - Split bills (beta)"** | DIVIDLY: 0; `~1`: VIVIDLY (cl. 42/35) | **HIGH** | Low–medium |

### What the twist buys

Each step away from the descriptive words gains registrability and loses search value at the same rate. Bilsplitr and Splittero keep the search echo but inherit the descriptiveness refusal or collide with Splitero, Splitteroo and Spliteo. Merizo and Rachuno are clean, but they are ordinary coinages: no English speaker types "merizo" while looking for a bill splitter, so they get no SEO benefit. They compete with Rimbli and Tabwick on equal terms, and they do not beat them. Merizo sounds less English than either. Rachuno and Podzielnik read Polish, which fails the "sounds English" preference (`name-candidates.md`).

## 3. Hybrid: distinctive brand + descriptive subtitle

**How the stores work:**
- **App Store:** *App Name* up to **30 characters**; *Subtitle* up to **30 characters**, shown under the name (one ASO source says the display cuts it at about 26); a hidden *Keywords* field of **100 characters**, comma-separated, per localisation. Name, subtitle and keywords are all indexed for search. The name carries the most weight, and repeating a word across the fields adds nothing.
- **Google Play:** title up to **30 characters**, plus an 80-character short description and a 4,000-character full description, all indexed. Play has no keyword field.
- Each storefront locale gets its own name, subtitle and keywords, so PL can say *Podział rachunków* while EN says *Bill Splitter*.

**Typical listing patterns:**
- Name `Tabwick – Bill Splitter` (23 chars) or `Rimbli: Split Bills` (19 chars), with the subtitle `Split costs with friends` (24) and keywords such as `expense,group,trip,share,settle,owe,roommates,tricount,…`. Competitor brand names must **not** go in the keywords (App Review Guideline 2.3.7 rejects that).
- Alternatively, keep the name clean (`Rimbli`) and put the descriptor in the subtitle (`Bill Splitter for Friends`, 25 chars). This works too, but the title carries more search weight, so a descriptor in the title ranks better.

**Does it get the benefit without the weakness?** Yes, and it is what the incumbents already do: "Splid – Split group bills", "tricount: Split & Settle Bills", "splitty: Split Bills & Tip" and "SplitIt: Group Bill Splitter". The USPTO record above shows the same thing from the legal side: the descriptive tail ("SPLIT BILLS WITH EASE") is simply disclaimed, and protection rests on the distinctive head. You register the head only (RIMBLI or TABWICK in cl. 9/36/42), and the descriptive tail stays free to use, change per locale, or A/B-test. Limits: "bill splitter" is a heavily contested keyword, so the descriptor brings relevance, not ranking; rank still comes from installs, ratings and retention. The descriptor also makes the store listing look like the other 129.

## Top picks

1. **Hybrid, Rimbli or Tabwick + descriptor** (recommended): `Rimbli – Bill Splitter` / `Rimbli: podział rachunków`. It gets the full keyword benefit and keeps a registrable mark.
2. **Merizo** (best twisted variant): Greek "I share out", `.app` and `get….app` free, `.com` parked, 0 store or USPTO conflicts. **LOW** risk. But it has no SEO advantage over Rimbli and sounds less English.
3. **Rachuno** (PL-flavoured): `.app`, `.com` and `.pl` all free; 0 conflicts. **LOW** risk. PL users hear *rachunek*, EN users split on the `ch`; it reads as Polish or Italian, not English.

Not recommended: Podzielnik (descriptive in PL, unsayable in EN), Bilsplitr (unregistrable), Splittero (SPLITERO cl. 36 + Splitteroo), Dividly (two "Divide/Divid" splitters on Play), Moiro (one letter from MIRO), Isoly ("isolation").

## Next steps if relevant

- Settle the store title string per locale (EN `… – Bill Splitter`, PL `… – podział rachunków`, both at most 30 characters), and draft the 100-character keywords per locale.
- If Merizo or Rachuno is to be pursued, run a deep screen in the style of `deep-screen-rimbli.md` (TMview/EUIPO/UPRP cl. 9/36/42; `merizo.com` ownership and price).
