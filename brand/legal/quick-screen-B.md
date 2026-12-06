# Quick screen B: Rovni, Kolo, Kumi, Turni, Spinka

Date checked: 2026-12-05 (all checks). A fast filter, not a clearance search. Ratings follow the scale in the brief: GREEN means no same-category conflict and .app is free or cheap. AMBER means conflicts in adjacent goods, or a domain is taken but workable. RED means a same-category conflict, a strong famous mark, or a bad meaning.

How each check was run:

1. **Domains:** `dig NS`, `whois` for .com, and the Google Registry RDAP (`pubapi.registry.google/rdap/domain/<name>.app`) for .app. Live sites were fetched with `curl`.
2. **App Store:** iTunes Search API, `entity=software`, countries `us` and `pl`, limit 25.
3. **Google Play and web:** web search for `"<name>" app OR fintech OR payments` and similar queries. Google Play was covered only through those web-search results; the Play Store itself was not queried.
4. **Trademarks:** web search for indexed USPTO mirrors (Justia, Markinton, Trademarkdir) and UK IPO journal pages. **TMview, EUIPO, UPRP and USPTO were not checked directly** (they need JavaScript or a CAPTCHA; see `screen.md`, Method).
5. **Meaning:** from `name-longlist.md`, plus spot checks.

---

## Rovni: GREEN

- **Domains:** `rovni.app` is **free** (RDAP 404). `rovni.com` was registered in 2018 at Namecheap and is **parked** (a Parity Domains marketplace lander), so it is probably for sale.
- **App Store (US/PL):** no app called Rovni. The nearest result is "Rovvi: Stress & Smart Alarm" (Health), which is not relevant. A developer named "art rovny" publishes Russian firefighter reference apps (Education).
- **Web/Play:** no fintech, payments or splitting product called Rovni. Near-miss: **Rova**, a multi-currency payments app ([App Store](https://apps.apple.com/bb/app/rova-app/id1552432331)). It shares the first three letters but is a different word.
- **Trademarks (indexed):** no ROVNI or ROVNY mark. The near marks are ROVINI (glassware), ROVNIK (furniture, cl. 20; another filing in cl. 25 is dead), ROVANI and ROVNER, all in unrelated goods ([markinton ROVNIK](https://markinton.com/trademark/rovnik-99240556), [Justia ROVINI](https://trademark.justia.com/792/65/rovini-79265897.html)).
- **Meaning:** It sounds like PL *równi* ("equals") and Czech/Slovak *rovný* ("level, straight"). In RU slang *ровный* means "a decent, solid guy", which is positive. There is a Ukrainian city called Rivne (Ровно in Russian), a neutral link. Nothing negative in EN or DE. The risk is spelling: Polish speakers may write *Równi* or *Rowni*.
- **Verdict:** The cleanest of the five. .app is free, there is no category conflict, and the meaning fits the product. Carry it to deep screening.

## Kolo: RED

- **Domains:** `kolo.app` was registered in 2020 and is an **active product**: "Kolo – Do useful things with runtime data", a developer tool. `kolo.com` was registered in 2000 and is an **active brand**: "Kolo | The World's Best Photo Albums" (Kolo LLC).
- **App Store:** a crowded field, including in finance:
  - **Kolo Wallet** (Finance, Hardline Holding Ltd). A crypto wallet with a payment card, spending and bank transfers; updated 2026-12-05 and listed in the PL store ([App Store](https://apps.apple.com/pl/app/kolo-wallet/id6740210180)).
  - **Kolo** (Finance, Ibrahim Software Developers Group). Money transfers to West Africa ([App Store](https://apps.apple.com/us/app/kolo/id6477969748)).
  - Others: Kolomoni Personal Banking (Finance), Kolo – Eastern European Dating, Kolo – Home Design, Kolo AI, Kolo (Cotizap, Productivity), Kolo App and Kolo Events (Social).
- **Web/Play:** Kolo crypto wallet and card: SEPA transfers, Apple/Google Pay, a business offering, and its own claim of more than 100k wallets ([BeInCrypto](https://beincrypto.com/kolo-digital-wallet-debit-card), [Product Hunt](https://www.producthunt.com/products/kolo)). Also on Google Play: "Kolo: Tame your bank accounts", a bank-account aggregator ([Play](https://play.google.com/store/apps/details?id=com.kolomyapp)). Kolo Fullrange (MX) offers savings, loans and payments ([App Store](https://apps.apple.com/mx/app/kolo-fullrange/id1525735244)). PayKolo ([App Store](https://apps.apple.com/gd/app/paykolo/id1643414487)).
- **Trademarks (indexed):** many US KOLO marks. Kolo LLC holds filings in 9 classes, including cl. 9 ([Trademarkdir](https://trademarkdir.com/owner/kolo-llc)). KOLO DC (cl. 9/35/37/38/42/45) ([markinton](https://markinton.com/trademark/kolo-dc-79448612)). The search did not show a cl. 36 KOLO mark, but the crypto wallet probably has filings that the indexed results did not surface.
- **Meaning:** PL *kolo* is slang for "a bloke", and *koło* means circle or wheel. In the Balkans the *kolo* is a circle dance. Not negative, but the PL register is offhand ("jakiś kolo").
- **Verdict:** Several finance apps already use the exact name (crypto wallet and card, remittance, bank aggregator), and both domains are in active use. Drop it.

## Kumi: AMBER, leaning RED

- **Domains:** `kumi.app` was registered in 2022 and is **active**: a Vercel-hosted site behind a security checkpoint, so the product was not identified. `kumi.com` was registered in 1997 (Xiamen 35.com registrar) and does not resolve or respond, so it is probably held long-term.
- **App Store:** **KUMI Corporation Ltd** has about 10 apps under the exact name (KUMI, KUMI Life, KUMIWear, KUMI Ring, KUMI365, KUMI Guard and others). These are wearable and smart-ring companion apps in Utilities and Health, listed in the US and PL stores ([App Store](https://apps.apple.com/us/app/kumi/id1594330771)). Also KUMI – Photo Collage (Photo) and Kumi Sushi. Nothing in finance or splitting.
- **Web/Play:** no Kumi expense-splitting, payments or fintech product found.
- **Trademarks (indexed):** many US KUMI marks in **cl. 9**:
  - Kumi Health GmbH (DE): software, cl. 9/41/42/44 ([markinton](https://markinton.com/trademark/kumi-79338780), [GleanMark](https://gleanmark.com/owner/kumihealthgmbh)).
  - Shenzhen Huibaizhou Electronics: cl. 9/14/35, including a registration in Jan 2026 ([Justia](https://trademarks.justia.com/889/51/kumi-88951277.html), [markinton](https://markinton.com/trademark/kumi-99234981)).
  - A KUMI cl. 35 filing ([Justia](https://trademarks.justia.com/905/48/kumi-90548042.html)).
  - No KUMI mark in cl. 36 was seen.
- **Meaning:** JP *kumi* means group or team, and PL *kum* means a close mate. Hebrew *kumi* means "get up" (feminine), as in *talitha kumi*. Swahili *kumi* means "ten". In PL, *kuma* can mean a gossip, which is mild. Very close to **Kimi** (Moonshot AI's well-known assistant app), which appears in the same search results.
- **Verdict:** No finance conflict, but cl. 9 is crowded with live KUMI marks (an EU owner among them), there is an established KUMI app family, and both domains are taken. Weak registrability for software. Keep only as a backup.

## Turni: AMBER

- **Domains:** `turni.app` was registered in 2019 and renews to 2029. No site responded, so it is probably held but unused. `turni.com` was registered in 2003 (Sav.com) and does not respond, so it is probably held or parked.
- **App Store:** no exact "Turni" app in the US or PL search results. Indexed listings show a **Turni** queue and appointment app by Aura Systems Co. (booking a place in line at banks and clinics) ([App Store](https://apps.apple.com/pl/app/turni/id1488685426?l=pl)). The lookup API returns nothing for that ID, so it has probably been removed. Others: Turno Cleaners/Hosts, AppTurni ([App Store](https://apps.apple.com/app/appturni/id6753025983)), Turnsy "turn-taking app".
- **Web/Play:** *turni* is the **Italian plural of "turno" (shifts)**, so a large set of Italian shift-roster apps carry the word generically ("Turni Forze di Polizia", "Registra Turni", "CalendarioTurni"). No fintech match. Near-miss: **TurnStay**, a South African cross-border travel-payments fintech ([ITWeb](https://www.itweb.co.za/article/turnstay-scales-from-start-up-to-r1bn-transactions/dgp45qaBljkvX9l8)), which is a different word.
- **Trademarks (indexed):** no TURNI mark. Near marks: TURANI (cl. 28), TURRI (furniture; also a cl. 9/35 filing), TURN.IO (EUIPO, registered 2022) ([markinton TURANI](https://markinton.com/trademark/turani-88952462), [TrademarkElite TURN.IO](https://trademarkelite.com/europe/trademark/trademark-detail/018526336/TURN-IO)).
- **Meaning:** EN suggests "turn" and is close to "tourney". In PL it is close to *turniej* (tournament). In IT it is a **common word ("shifts")**, which makes it descriptive or weak in Italy and hard to search. Nothing negative in DE.
- **Verdict:** No category conflict, but both domains are taken (probably for sale), and it is a generic Italian word with many roster apps. Workable if a variant domain is acceptable.

## Spinka: RED (meaning and association, not a register conflict)

- **Domains:** `spinka.app` was registered **2026-08-18** and is **active**: "Spinka · chůvička ze dvou telefonů", a Czech baby-monitor app. `spinka.com` was registered in 1997 (IONOS) and points to a dead Wix site (submarineproductions.com), so it is held.
- **App Store:** no Spinka app. A search for "spinka" in the PL store returns **Blok Ekipa** games, because they are published under the SPInka brand ([App Store](https://apps.apple.com/pl/app/blok-ekipa-na-rejonie/id1185245649)).
- **Web/Play:** no fintech or payments match. Main association in PL: **SPInka Film Studio** (Bartosz Walaszek), the well-known YouTube studio behind the crude adult cartoons *Blok Ekipa* and *Kapitan Bomba* ([Wikipedia](https://www.wikipedia.org/wiki/Blok_Ekipa), [Last.fm](https://last.fm/music/SPInkafilmstudio)). There are also Blok Ekipa games and merchandise under that brand.
- **Trademarks (indexed):** no SPINKA mark seen. Near marks: SPINTA (bicycles), SPINEA (gearboxes), SPINK (UK, construction). Whether SPInka studio has a PL or EU mark was **not checked** (UPRP and EUIPO were not reachable). It is likely, given the merchandise.
- **Meaning:** PL *spinka* means a clip or cufflink, which is the intended sense. But PL slang ***spina* / *spinać się*** means tension, getting uptight or edgy ("bez spiny" = no stress) ([kaikki.org](https://kaikki.org/dictionary/Polish/meaning/s/sp/spina.html), [sublearn](https://sublearn.com/learn/pl/phrases/nie-ma-co-si%C4%99-spina%C4%87)). That is a bad echo for a money-between-friends app. In DE there is a weak *spinnen* ("to be nuts"). EN is neutral. Spinka is also the name of a Hasidic dynasty.
- **Verdict:** For the PL market the name calls up a crude cartoon studio and the slang for "getting tense". The .app domain was registered only months ago by an active Czech app. Drop it.

---

## Summary

| Name | Rating | .app | .com | Biggest issue |
|---|---|---|---|---|
| Rovni | GREEN | free | parked (probably for sale) | PL respelling *Równi*; near-miss Rova (payments) |
| Kolo | RED | active (dev tool) | active (photo albums) | Kolo Wallet crypto card app (Finance, PL store) plus other Kolo finance apps |
| Kumi | AMBER/RED | active (unknown) | held since 1997 | Crowded cl. 9 KUMI marks (Kumi Health GmbH, Shenzhen) and the KUMI Corp app family |
| Turni | AMBER | held, unused | held, unused | Generic IT word "shifts"; both domains taken |
| Spinka | RED | active (CZ baby monitor) | held | PL association with SPInka Film Studio (Blok Ekipa) and slang *spina* (tension) |
