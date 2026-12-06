# Quick screen D: Mili, Pario, Tilo, Mosti, Spoko

Date checked: 2026-12-05. A fast filter, not a clearance search. Ratings follow the scale in the brief: GREEN (no same-category conflict, .app free or cheap), AMBER (adjacent-goods conflict or domain taken but workable), RED (same-category conflict, strong mark, or bad meaning).

Sources and limits:

- Domains: `whois` for .com, Google Registry RDAP (`pubapi.registry.google/rdap`) and `dig NS` for .app, plus an HTTP fetch of each site.
- App Store: iTunes Search API, `country=us` and `country=pl`, 25 results, filtered to near-exact titles.
- Google Play and the web: web search only. Google Play was not queried directly; Play hits come only from what the web search returned.
- Trademarks: indexed USPTO mirrors (Justia, Markinton, Trademarkdir), UK IPO Trade Mark Journal and CIPO pages found by web search. EUIPO, TMview, UPRP and WIPO were **not checked directly** (JavaScript apps or CAPTCHA; see `screen.md`, Method).

## Summary

| Name | Rating | .app | .com | Biggest conflict |
|---|---|---|---|---|
| Spoko | **RED** | Taken: active product | Taken (redirects to a US real-estate site) | SPOKO: a Polish money-transfer app (PU Group) on spoko.app, Finance category in the App Store in US and PL |
| Mili | **AMBER/RED** | Taken: parked at Afternic (for sale) | Taken since 1994 | Mili Software Inc.: "Mili: AI Meeting Assistant", listed in the Finance category, and a pending US MILI application (class 42, wealth-management SaaS). Also MiliPAY (Finance) |
| Pario | **AMBER** | Taken, no content | Taken since 1996 | "Pario Finance Tracker": a Turkish personal-finance and expense-tracking app in the App Store (Finance) |
| Tilo | **AMBER** | Taken: on Squadhelp NS (likely for sale) | Taken: tilo GmbH (floors, DE) | Tilopay: a Costa Rican payments company. Tilo Tech GmbH (TILORES, classes 9/42). "Tilo: Currency Converter" app |
| Mosti | **GREEN/AMBER** | **Free** (RDAP 404, no NS) | Taken since 2001 (Namecheap, no live site) | No software or finance namesake found. Nearest: MOSTI MONDIALE (CA, wine must) and the Malaysian ministry acronym MOSTI |

## Spoko: RED

- **Domains:** `spoko.app` registered 2020-03-04, live: "SPOKO money transfers" (EN/PL/UA/RU), PU Group. `spoko.com` registered 1997 (Squarespace), redirects to redsign.com (Utah real estate).
- **App Store:** "SPOKO money transfers", Finance, seller PU GROUP LIMITED, [id1534419672](https://apps.apple.com/us/app/id1534419672), shown in both US and PL. Others: "Spoko: Focus & App Blocker" (Productivity), SPOKO GYM, Spoko Cafe, SPOKO PARK, and Spoko.ai Inc ("UpliftOS", Business).
- **Web:** SPOKO is a Warsaw-based remittance fintech, formerly Pay Ukraine, with UK launch coverage: [Finextra](https://www.finextra.com/pressarticle/83690/polish-remittance-outfit-spoko-targets-south-east-asian-community-in-uk-launch), [Financial IT](https://financialit.net/news/payments/spoko-boosts-international-growth-targeting-uk-money-transfer-market), [The Paypers](https://thepaypers.com/payments-general/spoko-enters-the-uk-market-by-targeting-south-asian-migrant-workers--1244092), [CB Insights](https://www.cbinsights.com/company/spoko), [Trustpilot](https://ca.trustpilot.com/review/spoko.app).
- **Trademark:** no SPOKO filing found in indexed mirrors. EUIPO and UPRP were not checked directly, and a PU Group EU/PL filing is plausible.
- **Meaning:** PL *spoko* = "cool, no worries" (very common slang, so many PL namesakes). EN: faint "spooky". DE: none.
- **Verdict:** a same-category (money transfer, Nice 36/9), same-market (PL) product on the very `.app` domain. Drop.

## Mili: AMBER/RED

- **Domains:** `mili.app` registered 2018-05-08, NS `ns1/ns2.afternic.com` (parked, for sale at Afternic; price unknown). `mili.com` registered 1994 (Cloudflare), active.
- **App Store (US/PL):** "Mili: AI Meeting Assistant", **Finance** category, Mili Software Inc. ([id6740261542](https://apps.apple.com/app/id6740261542)). "MiliPAY", Finance, Parsa Technologies (id6760575426). Others: "Mili" (Medical), "Mili App" (Health, ki elements GmbH), "MILI" (Productivity, Indonesia), and MiLi hardware accessories (Shenzhen Hali-Power).
- **Web:** nothing found for "Mili" as an expense-splitting app.
- **Trademark (indexed mirrors):**
  - US 99616632 MILI, Mili Software Inc., class 42, pending (filed 2026-01-27), "SaaS for wealth management professionals incorporating AI agents": [Justia](https://trademarks.justia.com/996/16/mili-99616632.html).
  - US 77600628 / 3634605 and 90820114 / 6807122 MILI, Hali-Power, class 9 (hardware accessories), live: [markinton](https://markinton.com/trademark/mili-77600628), [markinton](https://markinton.com/trademark/mili-90820114).
  - US 99257068 "9 MILI", new application: [Justia](https://trademarks.justia.com/992/57/9-99257068.html).
  - UK00004215619 MILI, classes 36, 37, 43, owner not seen: [UK TMJ 2025/036](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-036/UK00004215619.html).
- **Meaning:** PL *mili* = "nice, kind" (masculine-personal plural). EN: vowel ambiguous (MIL-ee or MEE-lee); milli-; faint Milli Vanilli. DE: none. Also a common given name or nickname (crowded).
- **Verdict:** a crowded name with a financial-software owner (Mili Software, Finance category plus a class 42 filing) and a UK class 36 mark. Weak candidate; at best a deep screen only if the UK class 36 owner turns out to be unrelated.

## Pario: AMBER

- **Domains:** `pario.app` registered 2020-11-17 (Cloudflare NS, no visible content). `pario.com` registered 1996 (Bluehost), behind ModSecurity; no product seen.
- **App Store:** "Pario Finance Tracker", **Finance**, developer fatih gungor ([id6749767078](https://apps.apple.com/py/app/pario/id6749767078)), a Turkish income/expense tracker with budgets and subscriptions (indie, 2025). "Pario" (Productivity, WeCreate Germany GmbH, id6745171729). "Pario App" (Sports).
- **Web:** no payments or fintech company named Pario. Look-alikes in payments: Paio, Dapio, Barion, Pago (different words).
- **Trademark (indexed mirrors):**
  - PARIO (Pario Engineering & Environmental Sciences), US and CA, live, engineering services: [Justia 87527182](https://trademarks.justia.com/875/27/pario-87527182.html), [CIPO 1706228](https://ised-isde.canada.ca/cipo/trademark-search/1706228).
  - PARIO, individual (Mark Smith), **class 9**, pending (Jan 2026), plus 99577672 (dispatching robots, NOA issued): [markinton 99313339](https://markinton.com/trademark/pario-99313339), [gleanmark](https://gleanmark.com/trademark/uspto-99577672).
  - Pario, LLC, class 21, pending. PARIO, INC. 2002 filings, dead: [Justia owner](https://trademark.justia.com/owners/pario-inc-1236335).
- **Meaning:** Latin *pario* = "I bear, produce" (neutral). EN: echoes "par" / "parity". PL: nothing negative. IT: Parioli (Rome district) is harmless. DE: none.
- **Verdict:** a small indie finance tracker of the same name and a pending US class 9 PARIO make it adjacent rather than blocking. Both domains are taken. Workable but not clean.

## Tilo: AMBER

- **Domains:** `tilo.app` registered 2024-07-13, NS `ns1/ns2.squadhelp.com` (Squadhelp/Atom marketplace, so likely for sale, typically premium-priced), behind a Cloudflare challenge. `tilo.com` registered 2000: tilo GmbH, "tilo macht den Boden" (Austrian/German flooring brand), active.
- **App Store (US/PL):** a crowded field of more than 12 "Tilo" apps. Closest to us: "Tilo: Currency Converter" (Travel, id6757310918) and "Tilo POS" (Business). Also "Tilo – Time Log", "Tilo: Photo Collage", "Tilo – Affitti brevi", "tilo Floor Layer" (tilo GmbH) and several puzzle games.
- **Web:** Tilopay (Costa Rica, payment gateway, product "TiloLink"): [CB Insights](https://www.cbinsights.com/company/tilo). "Tilo Pay" processor listing: [lendsqr](https://lendsqr.com/providers/Tilo%20Pay). Trilo (UK open-banking pay app, different word).
- **Trademark (indexed mirrors):** no exact TILO in class 9/36 found. Nearby marks: TILORES, Tilo Tech GmbH, classes 9/42, live ([markinton](https://markinton.com/trademark/tilores-79362180)); TILLO class 36, abandoned ([trademarkdir](https://trademarkdir.com/owner/tillo)); TOTILPAY, dead. The EU/DE register was not checked directly, and a "tilo" mark by tilo GmbH (flooring) is likely but in unrelated goods.
- **Meaning:** DE: a male given name (Tilo/Thilo). EN: vowel ambiguous (TEE-loh or TIE-loh). PL: read as "tylo", close to *tył* / *tyłek* (back / butt); faint, but worth a native gut-check.
- **Verdict:** no exact same-class mark seen, but a payments namesake (Tilopay), a very crowded App Store, and both domains taken (.app likely premium). Workable only if the deep screen is clean.

## Mosti: GREEN/AMBER

- **Domains:** **`mosti.app` is free** (RDAP 404, no NS on 2026-12-05). `mosti.com` registered 2001 (Namecheap), no response over HTTP, so probably held or parked. The owner was not identified.
- **App Store (US/PL):** no app titled Mosti. The only hit is the developer "Stian Mosti" (game "Tents & Trees").
- **Web:** no software, payments or fintech product named Mosti. Nearest: Mosta, a stablecoin banking platform launching in the EU in 2027 (different word): [FinTech Futures](https://www.fintechfutures.com/business-banking/mosta-europe-launch-openpayd-crossmint-technology-partnership). MostMoney (Mongolian bank app).
- **Trademark (indexed mirrors):** no exact MOSTI mark in software or finance. MOSTI MONDIALE (CA, wine must, "must of the world"), active, registration 2489800 ([trademarkregistration.app](https://trademarkregistration.app/Trademark/Details/75554513)). Look-alikes MOSTY, MOSTIX and MOSTIA are in unrelated goods ([Justia MOSTY](https://trademarks.justia.com/901/26/mosty-90126385.html)).
- **Meaning:** PL: sounds like *mosty* (bridges), the intended meaning. Spelled with "i" it also echoes archaic *mości* ("Waszmość", a noble honorific) and *mościć się* (to settle in), which is harmless and old-fashioned. IT: *mosti* = grape musts (plural of *mosto*), harmless. DE: *Most* = must or cider, harmless. EN: echoes "mostly"; MOSTI is also the acronym of Malaysia's Ministry of Science, Technology and Innovation (not a trade conflict, but it dilutes search).
- **Verdict:** the cleanest of the five. `.app` is free at standard price and no same-category namesake was found. The weak points are the taken `.com` and the Malaysian-ministry acronym. Recommend it for the deep screen.
