# Quick screen G: Cairn, Kilter, Lindy, Potluck

Fast filter, not clearance. Date checked for every item: **2026-12-05**.

How each check was done (same method as `quick-screen-A.md`):

1. **Domains:** `dig NS` and `whois` on `.com`; Google Registry RDAP (`pubapi.registry.google/rdap`) on `.app` (port-43 whois for `.app` did not resolve); then an HTTP fetch to tell a live product from a parked page. One `get<name>.app` and one `<name>app.com` variant per name.
2. **Apple App Store:** iTunes Search API, `entity=software`, `limit=25`, `country=us` and `country=pl`, filtered to titles containing the name; key hits re-read with the lookup API.
3. **Google Play and the web:** web searches for "<name> app", split expenses, fintech and payments. Google Play was covered only through indexed search results and was **not queried directly**.
4. **Trademarks:** indexed USPTO mirrors (Justia, Markinton, Trademarkdir, Trademark Elite) and the UK IPO Trade Mark Journal. TMview, EUIPO, UPRP and WIPO were **not checked directly** (JavaScript apps / CAPTCHA, see `screen.md`, Method). A miss here does not mean a name is clear.
5. **Meaning:** EN, PL, DE, NO/SV, plus the natural Polish reading.

Ratings: GREEN = no same-category conflict and `.app` free or cheap. AMBER = adjacent-goods conflicts, or domain taken but workable. RED = same-category conflict, strong mark, or bad meaning.

## Summary

| Name | Rating | .app | .com | Biggest conflict |
|---|---|---|---|---|
| Cairn | **RED** | Taken, live (Cairn hiking/trip-sharing app) | Taken, live (personal portfolio, since 1995) | App Store: "Cairn – Your Expense Tracker", a travel expense tracker in Finance (June 2026) |
| Kilter | **AMBER** | Taken (Cloudflare, 2024, no response); `getkilter.app` free | Taken (since 1994, Wix error page) | "Kilter: Money & Retirement" personal-finance app (Finance, Dec 2026); Kilter LLC class 9 climbing-board marks |
| Lindy | **AMBER** | Taken (2018, no response); `getlindy.app` free | Taken, live (Lindy Electronics, DE) | Lindy.ai (AI assistant) with a pending LINDY class 9 application; Lindy Electronics class 9 in the EU |
| Potluck | **RED** | Taken, parked (Sav.com, lander, likely for sale) | Taken (since 1995) | `getpotluck.app`: "Potluck — Your bills. Your people." a live bill-splitting product |

---

## Cairn: RED

**Domains**
- `cairn.app`: registered 2018-05-08 (Squarespace). **Live:** redirects to cairnme.com, "Cairn Hiking and Safety Tracking" (share trip plans with friends).
- `cairn.com`: registered 1995 (1API). **Live:** a personal portfolio site (Douglas Goodwin).
- `getcairn.app`: registered 2026-02-05 (Registrar.eu), Cloudflare, returns error 525. `cairnapp.com`: registered 2014, redirects to the same hiking app.

**App Store (US/PL)**, 17 US titles with "Cairn". Most relevant:
- [**Cairn - Your Expense Tracker**](https://mwm.ai/apps/cairn-your-expense-tracker/6762088614) (id6762088614): Finance, Juergen Klaassen, released 2026-06-10. A travel expense tracker, multi-currency. **Same category** (expenses on trips), solo rather than group.
- [Cairn Financial Group](https://apps.apple.com/pl/app/cairn-financial-group/id1582640033): Finance, client portal of a financial planner.
- [Cairn – Hiking Safety Tracker](https://apps.apple.com/us/app/cairn-hiking-safety-tracker/id964300002): Health & Fitness, since 2015, owns `cairn.app`.
- Many others: habit trackers, journals, games ([Cairn: Gentle Habit Tracker](https://apps.apple.com/us/app/cairn-gentle-habit-tracker/id6789920818), [Cairn Stone Balancing](https://apps.apple.com/us/app/cairn-stone-balancing/id1624504151), [Cairn: Interactive Fiction](https://apps.apple.com/us/app/cairn-interactive-fiction/id6773716278)). Very crowded name.

**Web and Google Play:** no group-splitting product named Cairn found; the expense tracker above is the closest.

**Trademarks (indexed mirrors)**
- CAIRN, The Game Bakers, class 9 (video game), [79380586](https://markinton.com/trademark/cairn-79380586).
- CAIRN, INC: four US marks, classes 35, 9, 41, 16 ([trademarkdir](https://trademarkdir.com/owner/cairn-inc)); goods not confirmed.
- Cairnstone, Inc.: class 36 filings ([trademarkdir](https://trademarkdir.com/owner/cairnstone-inc)).
- C CAIRN CAPITAL, class 36: cancelled 2018 ([Justia](https://trademark.justia.com/852/56/c-cairn-capital-85256638.html)).
- Cairn Energy PLC portfolio ([trademarkdir](https://trademarkdir.com/owner/cairn-energy-plc)); UK CAIRN RESEARCH classes 9/42 ([UK00004273327](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-042/UK00004273327.html)).

**Meaning**
- EN: a pile of stones marking a trail; Cairn terrier; Cairns (Australia). Positive, but a dictionary word: weak and crowded as a mark.
- PL: no meaning. Natural Polish reading is **KA-irn** or **KAJRN**, not the English **KERN**; the split flagged in the longlist is real.
- DE / NO / SV: no meaning (the local words are *Steinmann*, *varde*, *röse*).

**Verdict:** a 2026 "Cairn" expense tracker in Finance plus a very crowded app namespace and both domains in live use. Drop.

## Kilter: AMBER

**Domains**
- `kilter.app`: registered 2024-10-22 (Cloudflare). No HTTP response; owner unknown.
- `kilter.com`: registered 1994 (Squarespace). Returns a Wix "ConnectYourDomain" error page, i.e. held but not in use.
- `getkilter.app`: **not registered** (RDAP 404). `kilterapp.com`: registered 2020 (Namecheap, AWS DNS), no response.

**App Store (US/PL)**
- [**Kilter: Money & Retirement**](https://apps.apple.com/us/app/kilter-money-retirement/id6826344640): Finance, Benjamin Black, released 2026-12-02. Net worth, spending and retirement tracker. **Adjacent** (personal finance, not group splitting), brand-new, possibly the `kilter.app` holder (not confirmed).
- [Kilter Board™ Climbing App](https://apps.apple.com/us/app/kilter-board-climbing-app/id6755110303) (Kilter LLC, Health & Fitness).
- [Kilter](https://apps.apple.com/pl/app/kilter/id6825708231) and [Kilter Remote](https://apps.apple.com/us/app/kilter-remote/id6443791289): Kilter AS (Norway), farm-robot companion apps.
- [Off The Kilter](https://apps.apple.com/us/app/off-the-kilter/id6777403355) (Social Networking), [Kilter Chiro](https://apps.apple.com/us/app/kilter-chiro/id6756325709), [Kilter PT](https://apps.apple.com/us/app/kilter-pt/id6758054760), [Kilter Knits](https://apps.apple.com/us/app/kilter-knits/id6742467971).

**Web and Google Play:** no Kilter splitting or payments product found.

**Trademarks (indexed mirrors)**
- KILTER, Kilter, LLC: class 9, climbing-wall software, notice of allowance June 2026 ([99622860](https://www.trademarkelite.com/trademark/trademark-detail/99622860/KILTER)); KILTER BOARD classes 9/28, also designating the UK ([WO0000001902232](https://www.ipo.gov.uk/t-tmj/tm-journals/2026-027/WO0000001902232.html)); EUTM 018366152 "Kilter", registered 2021 ([Trademark Elite](https://www.trademarkelite.com/europe/trademark/trademark-detail/018366152/Kilter)), classes not confirmed.
- KILTER, Elva Ventures Holdings Ltd: class 36, but the services are student housing / real estate, pending ([98734547](https://markinton.com/trademark/kilter-98734547)).
- KILTER, Kilter, Inc. (WI): class 9, reg. 5797231, **cancelled**.
- Kilter AS owner page on Justia ([link](https://trademark.justia.com/owners/kilter-as-6006347)), agricultural robotics.

**Meaning**
- EN: *in kilter* = in good order; the everyday phrase is **off-kilter** (askew, wrong), so the first association for many native speakers is slightly negative.
- PL: no meaning; read naturally as **KIL-ter**, same as English. Easy.
- DE / NO / SV: no meaning (the Scandinavian *kilt* is unrelated). Kilter AS is a Norwegian company, so the word is in use there as a brand.

**Verdict:** no same-category conflict found, but a brand-new Kilter finance app and active class 9 marks (climbing) make it crowded; `getkilter.app` is free. Workable only after a proper class 9/36 search.

## Lindy: AMBER

**Domains**
- `lindy.app`: registered 2018-05-08 (Squarespace). No HTTP response.
- `lindy.com`: registered 1995 (InterNetX). **Live:** Lindy Electronics (German cables and AV hardware, `lindy.com/en/`).
- `getlindy.app`: **not registered** (RDAP 404). `lindyapp.com`: registered 2025-06 (GoDaddy), redirects to `/lander` (parked).

**App Store (US/PL)**, no finance or splitting hit:
- [My Lindy](https://apps.apple.com/us/app/my-lindy/id6748916719) (GOGov, Utilities, a city services app).
- [Lindy Electronics](https://apps.apple.com/us/app/lindy-electronics/id6738185658) and [Lindy Pro Control](https://apps.apple.com/us/app/lindy-pro-control/id6754230673).
- [Lindy Essence](https://apps.apple.com/pl/app/lindy-essence/id6822374779): Productivity, published by a Brazilian payments company (UP Vendas Gestão de Pagamentos), a sales-consultant tool that takes payments. Adjacent.
- Shops and restaurants ([Lindy Lou's Boutique](https://apps.apple.com/us/app/lindy-lous-boutique/id1533021200), [Lindy's on 4th](https://apps.apple.com/us/app/lindys-on-4th-to-go/id6756323675)), one game.

**Web and Google Play:** no Lindy fintech, payments or splitting product found. The strongest web presence is **Lindy.ai**, an AI assistant / workflow-automation platform ([CB Insights](https://www.cbinsights.com/company/lindy/customers), [terms](https://www.lindy.ai/terms-of-service)). Lydia (French payments app with group pots) is visually close but a different word.

**Trademarks (indexed mirrors)**
- LINDY, Crivello Corp.: classes 9, 42, 45, virtual personal assistant software, filed 2023, status reported as opposition pending ([97859984](https://www.trademarkelite.com/trademark/trademark-detail/97859984/LINDY), [Justia](https://trademarks.justia.com/978/59/lindy-97859984.html)). Crivello matches the Lindy.ai founder's surname, but the link was not confirmed. Class 9 overlap, different goods.
- LINDY, RSV OPCO 4: class 9 caregiver software, **dead** ([86492153](https://markinton.com/trademark/lindy-86492153)).
- Lindy Electronics: EU class 9 marks expected (hardware, cables); not checked directly in EUIPO.

**Meaning**
- EN: the Lindy Hop (partner swing dance); also the "Lindy effect" (tech/finance idea that old things last). Light and positive.
- PL: no meaning; read as **LIN-dy**, same as English. Close to the given name Linda. Easy.
- DE: *Linde* = linden; *lind* = mild. Lindt (chocolate, class 30) is near in look.
- NO/SV: *lind* = gentle, mild (SV *lindra* = to relieve); positive.
- Not descriptive for an expense app; good registrability on the word itself.

**Verdict:** pleasant meaning and no finance conflict found, but class 9 is occupied by Lindy.ai's pending mark and Lindy Electronics; `getlindy.app` is free. Worth a deep screen.

## Potluck: RED

**Domains**
- `potluck.app`: registered 2020-07-25 (Sav.com), Afternic name servers, redirects to `/lander`: **parked, likely for sale** (price unknown).
- `potluck.com`: registered 1995 (Moniker). No HTTP response.
- `getpotluck.app`: registered 2026-08-14 (Cloudflare). **Live:** "Potluck — Your bills. Your people. All together." with "Splitfinder, Cards, Bills and Circles. A more connected way to share life's plans and expenses." **A same-category product.**
- `potluckapp.com`: registered 2014, for sale on HugeDomains.

**App Store (US/PL)**, 15 US titles; mostly recipes and event planning:
- [Potluck Coordinator](https://apps.apple.com/us/app/potluck-coordinator/id6763724451), [YoBring - Potluck Planner](https://apps.apple.com/us/app/yobring-potluck-planner/id6756013898), [Potluck: Recipe Organizer](https://apps.apple.com/us/app/potluck-recipe-organizer/id1462903763), [Potluck | Digital Cookbook](https://apps.apple.com/us/app/potluck-digital-cookbook/id1564768690) (Potluck App LLC).
- [Potluck: Shared Group Photos](https://apps.apple.com/us/app/potluck-shared-group-photos/id6828175407), [Potluck — Shared Albums](https://apps.apple.com/pl/app/potluck-shared-albums/id6780635590): group/social.
- [Potluck: Team Intelligence](https://apps.apple.com/us/app/potluck-team-intelligence/id6759871636) (Business).
- The `getpotluck.app` splitting product was not found in the store search (may be pre-launch).

**Trademarks (indexed mirrors)**
- POTLUCK, Potluck, Inc. (Nashville): class 9, software for organizing private events, trips and excursions, filed 2025-12-05, office action April 2026 ([99531922](https://markinton.com/trademark/potluck-99531922), [99531936](https://markinton.com/trademark/potluck-99531936)); sibling filings in classes 35 and 45 ([99532617](https://trademarks.justia.com/995/32/potluck-99532617.html), [99532646](https://trademarks.justia.com/995/32/potluck-99532646.html)). **Group trips: adjacent to splitting.**
- Potluck, Inc. older portfolio (POTLUCK, POTLUCK LABS, POTLUCK PARTY EASY) ([Justia owner](https://trademarks.justia.com/owners/potluck-inc-4763564)).
- POTLUCK, class 42, meal-swap SaaS ([99315812](https://trademarks.justia.com/993/15/potluck-99315812.html)); Maplebear (Instacart) class 9, **dead** ([90674734](https://markinton.com/trademark/potluck-90674734)).

**Meaning**
- EN: a shared meal where everyone brings a dish; a strong fit for chipping in, but a common dictionary word: descriptive-adjacent for group/shared-cost services and hard to register.
- PL: *pot* = sweat; read as **POT-luk**. The word "potluck" is little known in Poland, so the idea does not land for PL users.
- DE / NO / SV: no meaning; the concept is known as a borrowing (SV *knytkalas*, NO *spleiselag*).

**Verdict:** a live bill-splitting product at `getpotluck.app` and pending class 9 group-trip marks. Drop.
