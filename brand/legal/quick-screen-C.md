# Quick name screen, batch C: Nivo, Remiz, Tura, Fini, Sumi

Date checked: 2026-12-05. This is a fast filter, not clearance. It uses the method in `screen.md`: official registers (TMview, EUIPO, WIPO, USPTO) were **not checked directly**, because they are JavaScript apps or sit behind a CAPTCHA. Trademark coverage is indirect, through indexed USPTO mirrors (Markinton, Justia, Trademarkdir) and UK IPO journal pages.

Checks per name:
1. Domains: `whois` and `dig NS` for .com; `dig NS` plus an HTTP fetch for .app (the .app whois server did not resolve).
2. The Apple App Store through the iTunes Search API (`country=us` and `country=pl`).
3. Google Play (store search page) and web search.
4. Trademark hits on indexed mirrors.
5. Meaning in EN, PL and DE.

Ratings:
- **GREEN**: no same-category conflict, and .app is free or cheap.
- **AMBER**: an adjacent-goods conflict, or the domain is taken but workable.
- **RED**: a same-category conflict, a strong famous mark, or a bad meaning.

## Summary

| Name | Rating | .app | .com | Biggest conflict |
|---|---|---|---|---|
| Remiz | **AMBER** (best in batch) | Registered (Cloudflare NS, no site) | Registered 2002, parked | None found; only the domains are taken |
| Nivo | **AMBER** | Parked at Afternic (for sale) | Active (NIVO print shop, Delft) | Nivo Solutions Ltd, a UK fintech spun out of Barclays, with an iOS app; Nivea nearby |
| Tura | **RED** | Registered, placeholder logo page | Registered 1997, Cloudflare (403) | "Tura: Send Money Globally" (iOS, Finance, 2026) |
| Fini | **RED** | Registered (Cloudflare NS, no site) | Registered 2002 (privacy), no site | "Fini: Budget & Expense Tracker" (iOS and Play, Finance, 2026); Meniga "Fini" for banks |
| Sumi | **RED** | For sale at Aftermarket.com (premium) | Registered 2001, parked (lander) | "Sumi: Divide Gastos en Grupo" (iOS, Finance): a group expense splitter |

---

## Remiz: AMBER

**Domains**
- remiz.app: registered (NS nucum/khalid.ns.cloudflare.com). HTTPS did not answer, so no product is visible. It may be held privately; ask about it through a broker.
- remiz.com: registered 2002-06-24 (RU-CENTER). It redirects to a `ww547.remiz.com` parking page, so it is parked.

**App Store (US, PL):** no app titled Remiz. The results are all "Remix" apps (music, games, the fashion app "Remix Preloved Fashion"). Those are a visual near-miss only, in unrelated categories.

**Google Play:** no Remiz app. The near hits are "e-Remiza" apps (PL volunteer fire brigade tools), which are harmless.

**Web:** no company or product named Remiz in software or finance. Near-spellings in remittance:
- Remitz: white-label remittance software ([GoodFirms](https://www.goodfirms.co/software/remitz)).
- Riz Remit: an iOS money-transfer app ([App Store](https://apps.apple.com/app/riz-remit/id6447447057)).

Both differ by one letter or more and serve B2B or remittance customers. Low risk.

**Trademarks (indirect):** no REMIZ mark found. The nearest are REMIX marks: Remix Software, class 42 ([Trademarkdir](https://trademarkdir.com/owner/remix-software-inc)), and Remix Technologies, transport-planning software ([Justia](https://trademark.justia.com/owners/remix-technologies-llc-5359769)). Low risk: different word and different goods.

**Meaning**
- PL: *remiz* is the penduline tit; *remiza* is a fire station (harmless); *remis* is a draw or tie (on-concept).
- EN: none, though it reads close to "remix".
- DE: none (*Remis* is a draw in chess).
- FR: sounds like *remise* (discount, handing over), which is neutral to positive.

No negative meaning found.

**Verdict:** the cleanest name in this batch. It goes forward to deep screening, if a .app/.com purchase can be arranged or a variant domain (e.g. `remiz.money`, `getremiz.app`) is acceptable.

## Nivo: AMBER

**Domains**
- nivo.app: parked at Afternic (NS ns5/ns6.afternic.com, redirects to `/lander`). It is for sale, probably at a premium price.
- nivo.com: registered 1997 and active: "Drukkerij Delft | NIVO", a Dutch print shop. It is not for sale in practice.

**App Store**
- "Nivo" by Nivo Solutions Limited, Business, since 2018 ([App Store](https://apps.apple.com/us/app/nivo/id1302369689)). This is the UK fintech: a secure-messaging and ID-verification platform, now AI tools for mortgage brokers, Barclays' first tech spin-out, about $4.2M raised ([CB Insights](https://www.cbinsights.com/company/nivo), [IBS Intelligence](https://ibsintelligence.com/ibsi-news/fintech-nivo-secures-1m-funding-from-maven-and-barclays)).
- Others, all in unrelated categories: a water tracker ([link](https://apps.apple.com/us/app/nivo-the-simple-water-tracker/id6806855910)), "Nivo – Life Tracker", "Nivo – Timetable Alerts", NIVO Entregador (delivery), and a Dutch news app.

**Google Play:** "NIVO FINANCIAL SERVICES LLP" is a finance developer, plus Nivo ride-hailing (Niamey), Nivo Fitness and Amaze Nivo Rewards.

**Trademarks (indirect)**
- NIVO, classes 1 and 9: cancelled 2021 ([Markinton](https://markinton.com/trademark/nivo-86262256)).
- NIVO, Softrip LLC, classes 39 and 42: pending ([Markinton](https://markinton.com/trademark/nivo-99394466)).
- Beiersdorf owns NIVEA in many classes, including class 9 ([Justia](https://trademarks.justia.com/owners/beiersdorf-ag-1481034)). NIVEA is famous, and NIVO shares its first three letters.

**Meaning:** "level" in NL and Serbo-Croatian (*nivo*), and a spirit level in several languages. Nothing negative in EN, PL or DE.

**Verdict:** AMBER. Nivo is an active fintech brand (UK, financial services or class 36-adjacent) with an app, nivo.com is an active business, and NIVEA casts a shadow. It is usable only if deep screening shows no NIVO filing in class 36 or class 9 in the EU and UK. It ranks lower than Remiz.

## Tura: RED

**Domains**
- tura.app: registered (Cloudflare) and serving a page titled "TURA" with only a logo image. It is held by someone with a brand.
- tura.com: registered 1997 (Network Solutions), behind a Cloudflare challenge (403), so probably an active business.

**App Store**
- "Tura: Send Money Globally", Finance, released 2026-03-17 ([App Store](https://apps.apple.com/us/app/tura-send-money-globally/id6752587417)). This is a payments app in the same field.
- "tura: Travel Friends Nearby", Travel/social ([link](https://apps.apple.com/us/app/tura-travel-friends-nearby/id6757626507)). This is adjacent: group travel is our core use case.
- In PL: "Turan", a Turkish fintech money-transfer app.

**Google Play:** no exact "Tura" app in the top results; DBC TURA, Festes del Tura and Para Tura are unrelated.

**Trademarks (indirect):** Tura, Inc. (US) holds 14 US marks, mostly class 9; the goods were not visible ([Trademarkdir](https://trademarkdir.com/owner/tura-inc)). TURA 73542157 is a class 9 filing from 1985, possibly for eyewear ([Markinton](https://markinton.com/trademark/tura-73542157)).

**Meaning**
- PL: *tura* is a round, turn or tour (on-concept), but it is a common word, so namesakes are likely.
- EN: a near-homophone of "Torah".
- DE: none.

**Verdict:** RED. There is a live 2026 money-transfer app called Tura, a group-travel app called tura, an active tura.app holder, and a US owner with a class 9 portfolio.

## Fini: RED

**Domains**
- fini.app: registered (Cloudflare NS), no response over HTTPS.
- fini.com: registered 2002 (Network Solutions, privacy), no response. Neither is visibly for sale.

**App Store and Google Play**
- "Fini: Budget & Expense Tracker", Finance, 2026-07-22, on both iOS and Play ([App Store](https://apps.apple.com/us/app/fini-budget-expense-tracker/id6783416628)). This is a same-category consumer finance app.
- "Fini – Mental & Physical Health", 2021 ([link](https://apps.apple.com/us/app/fini-mental-physical-health/id1551074330)).
- "Oom by Fini" (Finiliar), a social app.

**Web:** Meniga, a banking-software company, launched "Fini", a financial-intelligence layer for banks, in July 2026 ([fintech.global](https://fintech.global/tag/fini/)). This is the same financial field, run by an established company. Fini, the confectionery brand (ES, class 30), is well known in candy.

**Trademarks (indirect):** no exact FINI mark found in classes 9 or 36 on the mirrors. Nearby marks:
- FINITI, classes 9, 36 and 42: dead ([Markinton](https://markinton.com/trademark/finiti-78964603)).
- FINIVI, class 36 portfolio ([Trademarkdir](https://trademarkdir.com/owner/finivi-inc)).

Meniga is likely to have filed for "Fini". Not checked directly.

**Meaning**
- FR/IT: "finished, done".
- EN: the vowel is ambiguous (FIN-ee or FEE-nee), and it is read as "fin-" (finance), which makes it generic in fintech.
- PL/DE: nothing negative.

**Verdict:** RED. A 2026 consumer finance app and Meniga's bank product use the exact name in the same field.

## Sumi: RED

**Domains**
- sumi.app: for sale on Aftermarket.com at a fixed "premium" price (NS ns1/ns2.aftermarket.com; the page offers Buy It Now through Escrow.com).
- sumi.com: registered 2001 (PublicDomainRegistry), parked on SmartName (redirects to `/lander`).

**App Store**
- "Sumi: Divide Gastos en Grupo", Finance, 2026-06-17 ([App Store](https://apps.apple.com/us/app/sumi-divide-gastos-en-grupo/id6779375640)). This is a group expense-splitting app: the exact same category.
- "Spending Tracker: Sumi", a personal finance app ([App Store](https://apps.apple.com/us/app/-/id6751497668)).
- "Sumi: Notepad Calculator" and "Sumi: Tape Calculator" (Utilities).
- About 15 other "Sumi" apps: Japanese learning, a manga translator, and the SUMI SUMI puzzle game.

The name is very crowded.

**Google Play:** several Sumi apps (Study Sumi, Sumi Koi, the SUMI SUMI puzzle). None of them is a splitter.

**Trademarks (indirect)**
- SUMI SUMI, Imagineer, class 9: registered 2021 ([Justia](https://trademarks.justia.com/900/62/sumi-90062828.html)).
- The SUMI- family from Sumitomo, class 9 (SUMI-MODULE, SUMI FORCE; [Markinton](https://markinton.com/trademark/sumi-force-79426203)).
- Sumi, an EUIPO mark owned by a Polish company, medical goods ([TrademarkElite](https://trademarkelite.com/europe/trademark/trademark-detail/016634784/Sumi)).
- "Sumi Trust", which refers to Sumitomo Mitsui Trust in finance ([Justia](https://trademark.justia.com/791/25/sumi-79125868.html)).

**Meaning**
- JP: *sumi* means ink, which is pleasant.
- PL: *sumy* means sums, and also catfish (harmless).
- EN/DE: nothing negative.

**Verdict:** RED. A live app with the same name already splits group expenses. The name is also heavily used, and the Sumitomo "SUMI" prefix family is present in class 9 and in finance.

---

Not checked directly, for all five names: TMview, EUIPO, UPRP, WIPO and USPTO (CAPTCHA or JavaScript; see `screen.md`). Google Play coverage is the first page of store search results only.
