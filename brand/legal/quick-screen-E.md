# Quick screen E: Kinly, Fello, Covey, Bevy

Fast filter, not clearance. Date checked for every item: **2026-12-05**.

How each check was done:

1. **Domains:** `dig NS` and `whois` on `.app` and `.com`, then an HTTP fetch to tell a live product from a parked page. Where `.app` was taken, `get<name>.app` and `<name>app.com` were checked too.
2. **Apple App Store:** iTunes Search API, `entity=software`, `limit=25`, `country=us`, `pl` and `no`. Titles are filtered to those containing the name. Key listings were opened via the lookup API for their descriptions.
3. **Google Play and the web:** web searches for "<name> app" plus split expenses, payments, fintech. Google Play was covered only through indexed search results and was **not queried directly**.
4. **Trademarks:** indexed USPTO mirrors (Justia, Markinton, Trademarkdir) and UK IPO journal hits. TMview, EUIPO, UPRP and WIPO were **not checked directly** (JavaScript apps / CAPTCHA, same limits as `screen.md`, Method). A miss here does not mean a name is clear.
5. **Meaning:** EN, PL, DE, NO/SV, plus other languages where something surfaced.

Ratings use the brief's scale. GREEN: no same-category conflict, and `.app` is free or cheap. AMBER: conflicts in adjacent goods, or the domain is taken but workable. RED: a same-category conflict, a strong mark, or a bad meaning.

## Summary

| Name | Rating | .app | .com | Biggest conflict |
|---|---|---|---|---|
| Kinly | **RED** | Taken, live (Kinly, K-12 staff observations) | Taken, live (Kinly, global AV/video-conferencing integrator) | KINLY registered in US classes 9/38/42 by Kinly AS (Norway, a home market) plus ~14 "Kinly" apps in the App Store, several family/social, one with household expenses |
| Fello | **RED** | Taken, live (redirects to fello.ai, real-estate AI) | Taken, live (Fello event tech rentals) | Two Finance apps named exactly "Fello": an Indonesian e-money wallet (P2P transfers) and an Indian SIP/investing app; FELLO registered in classes 9 and 42 |
| Covey | **AMBER, leaning RED** | Taken, for sale (Squadhelp / fortune.domains) | Taken, for sale (Afternic) | App Store: "Covey: Track Money & Budget" (Finance, Aug 2026); plus Franklin Covey brand in the background |
| Bevy | **RED** | Taken (IONOS, tiny placeholder page) | Taken, live (Bevy, community/events SaaS) | Bevy Labs: well-funded community/events platform with BEVY marks for event software; group-gathering category is adjacent to ours. Also the Bevy game engine (Rust) |

None is a clean pick. Covey is the only one without an exact-name live product on both domains, but it shares Finance with a new budgeting app.

---

## Kinly: RED

**Domains**
- `kinly.app`: registered (Google Cloud DNS). **Live:** "Kinly - k12 Staff Observations", staff evaluation tool for schools.
- `kinly.com`: registered 2005 (Key-Systems). **Live:** Kinly, workplace AV integration and video conferencing (the company in the longlist note).
- Variants: `getkinly.app` live ("Kinly — Your Adventure Concierge"); `kinlyapp.com` registered (Vercel, 503); `kinly.co`, `usekinly.com` registered. `trykinly.app` had no NS (looks free).

**App Store (US/PL/NO):** 14 titles containing "Kinly", all 2025–2026 launches, mostly family/social:
- [Kinly: LGBTQ+ Social App](https://apps.apple.com/us/app/kinly-lgbtq-social-app/id6744326607) (Social Networking)
- [KINLY Family Life](https://apps.apple.com/us/app/kinly-family-life/id6806909737) (Lifestyle) — includes **household expenses** tracking
- [Kinly Circle](https://apps.apple.com/us/app/kinly-circle/id6823538009) (Social Networking)
- [Kinly: Family Organizer](https://apps.apple.com/us/app/kinly-family-organizer/id6811460838), [Kinly: Family Calendar](https://apps.apple.com/us/app/kinly-family-calendar/id6822024460), [Kinly Family](https://apps.apple.com/us/app/kinly-family/id6759817767), [Kinly – Call & Connect](https://apps.apple.com/us/app/kinly-call-connect/id6761518459), and more.
- No Finance-category Kinly found.

**Web / Google Play:** no Kinly splitting or payments app found.

**Trademarks (indexed mirrors)**
- KINLY, reg. 6072200 (serial [88001414](https://trademarks.justia.com/880/01/kinly-88001414.html)), Kinly AS (Stavanger, **Norway**): classes 9, 35, 37, 38, 41, 42, 45. Registered 2020, live. Portfolio: [Kinly AS](https://trademarkdir.com/owner/kinly-as), [Kinly Holding B.V.](https://trademarkdir.com/owner/kinly-holding-b-v) (4 US marks).
- KINLY, serial [98635478](https://trademark.justia.com/986/35/kinly-98635478.html): pending application (2024), classes not seen.
- KINLY, serial [90154278](https://trademarks.justia.com/901/54/kinly-90154278.html): another filing, status not verified.
- EU/NO marks of Kinly AS very likely exist (Norwegian company); **not checked directly**.

**Meaning**
- EN: reads as *kin* + *kindly*, warm. PL: none; read "KIN-li" naturally (*kino* = cinema, harmless). DE: *Kinn* = chin. NO/SV: *kinn* (NO) / *kind* (SV) = cheek, harmless.

**Verdict:** pleasant name, but a Norwegian company holds KINLY in class 9/42 and the App Store is saturated with Kinly family/social apps. Drop.

---

## Fello: RED

**Domains**
- `fello.app`: registered (GoDaddy DNS). **Live:** redirects to fello.ai, "The first AI teammate built for real estate" (FlashHouse).
- `fello.com`: registered 2000 (GoDaddy). **Live:** Fello, event tech rentals (iPads, POS, kiosks).
- Variants: `getfello.app` live ("Fello - Find Friends for Your Whole Family"); `felloapp.com` for sale on HugeDomains; `usefello.com` registered. `fellopay.app` had no NS (looks free).

**App Store (US/PL/NO)**
- [Fello](https://apps.apple.com/us/app/fello/id1607602993) (**Finance**, PT Jatelindo Perkasa Abadi): Indonesian e-money — payments, **transfers between members**, top-ups.
- [Fello: Best SIP App](https://apps.apple.com/us/app/fello-best-sip-app/id1558445254) (**Finance**, India): digital gold, FDs, mutual funds.
- [Fello AI](https://apps.apple.com/us/app/fello-ai/id6761366063) (Business, FlashHouse); [Fello AI: Chat Bot Assistant](https://apps.apple.com/us/app/fello-ai-chat-bot-assistant/id6447705369) (Productivity).
- [hey fello](https://apps.apple.com/us/app/hey-fello/id6809885604), [Fellohub: Meet, Plan, Hang Out](https://apps.apple.com/us/app/fellohub-meet-plan-hang-out/id6810599085) (Social Networking).
- Near: [Money Fellows: Online Circles](https://apps.apple.com/pl/app/money-fellows-online-circles/id1113492041) (Finance, rotating savings circles); Fellow (AI meeting assistant, gay dating).

**Web / Google Play:** no Fello split-expense app; the payments hit is the Indonesian e-money app above.

**Trademarks (indexed mirrors)**
- FELLO, reg. 8014135 (serial [97152543](https://markinton.com/trademark/fello-97152543)), FlashHouse LLC: classes 35 and 42, registered 2025-11-04.
- FELLO, reg. 5790144 (serial [79225566](https://trademark.justia.com/792/25/fello-79225566.html)), Fello Holdings Limited: classes 9, 39, 41, 43, live (§ 71 accepted Oct 2025). Portfolio: [trademarkdir](https://trademarkdir.com/owner/fello-holdings-limited). International registration, so likely EU-designated too.
- FELLO, reg. 5808102 (serial [87917006](https://trademarks.justia.com/879/17/fello-87917006.html)): computer hardware rental and software development, live.

**Meaning**
- EN: from *fellow* / *fella*, friendly. PL: none; read "FEL-lo" naturally. DE: *Fell* = fur. NO/SV: none (root *félagi*). IT (literary/archaic): *fello* = wicked, cruel — minor, not a target market.

**Verdict:** two exact-name Finance apps (one doing P2P transfers) and live FELLO marks in classes 9 and 42. Drop.

---

## Covey: AMBER, leaning RED

**Domains**
- `covey.app`: registered, Squadhelp NS; redirects to a **for-sale** page on fortune.domains (price behind Cloudflare challenge, not seen; Squadhelp premiums are typically four figures).
- `covey.com`: registered 2003 (GoDaddy), Afternic NS — **for sale** (price not seen; one-word dictionary .com, expect high).
- Variants: `getcovey.app` registered (Cloudflare, 404); `coveyapp.com` registered (GoDaddy, blank page). `coveypay.app` had no NS (looks free).

**App Store (US/PL/NO)**
- [Covey: Track Money & Budget](https://apps.apple.com/us/app/covey-track-money-budget/id6780993438) (**Finance**, Covey Works LLC, released 2026-08-03, 8 ratings): personal budgeting/net worth, no group splitting. Same store category, small and new.
- [Covey](https://apps.apple.com/us/app/covey/id6760043682) (Social Networking): community for women in sports.
- [Covey Homes](https://apps.apple.com/us/app/covey-homes/id1663712982), [covey: AI agents at work](https://apps.apple.com/us/app/covey-ai-agents-at-work/id6817223004), [Coveys Village](https://apps.apple.com/pl/app/coveys-village/id6741134792) (Social), CoveyIQ (hunting), FranklinCovey apps.

**Web / Google Play:** no Covey split-expense or payments product found.

**Trademarks (indexed mirrors)**
- COVEY, reg. 6964738, Covey Inc (San Francisco): class 42, live (registered Jan 2023). Related class 9 filing [88136061](https://markinton.com/trademark/covey-88136061) is dead.
- COVEY, serial [99289708](https://markinton.com/trademark/covey-99289708), Covey Health LLC: classes 9 and 42 (health-information SaaS), pending, filed July 2025.
- [COVEY/LINK, LLC](https://gleanmark.com/owner/coveylinkllc) and [Franklin Covey Co.](https://gleanmark.com/owner/franklincoveyco): many marks (classes 9, 16, 41), training/leadership — "Covey" is a well-known surname brand.
- No COVEY mark in class 36 found. EU/PL **not checked directly**.

**Meaning**
- EN: a small flock of birds (partridge/quail); "a covey of friends" is rare but understood. Strong association with Stephen Covey (*7 Habits*). Hunting connotation in the US.
- PL: no meaning; reading splits — "KO-wej" (spelling) vs "KA-wi" (EN). Neither is negative. DE: none. NO/SV: none.

**Verdict:** the only name here without a same-name payments product, but a new Finance-category "Covey" budget app, live class 9/42 marks, and both domains on the premium aftermarket. Keep only as a fallback for deep screening.

---

## Bevy: RED

**Domains**
- `bevy.app`: registered (IONOS DNS). HTTPS fails; HTTP returns a 229-byte placeholder. Not live, owner unknown, not marked for sale.
- `bevy.com`: registered 2000 (Namecheap). **Live:** "Bevy: Your Community's Growth Partner" — community and events SaaS (Bevy Labs).
- Variants: `getbevy.app` has no NS but whois shows it registered (status ACTIVE); `bevyapp.com` for sale (Afternic). `joinbevy.app` had no NS (looks free).

**App Store (US/PL/NO)**
- [Bevy Organizer](https://apps.apple.com/us/app/bevy-organizer/id1327783361) (Bevy Labs, Utilities): event check-in.
- [Bevydoc](https://apps.apple.com/us/app/bevydoc/id6587572966) (**Finance**, BEVYTEC): borrower document portal for lenders.
- [Bevy](https://apps.apple.com/pl/app/bevy/id6572323226) (Food & Drink, Italy, PL/NO stores); [Bevy: Truth or Dare](https://apps.apple.com/us/app/bevy-truth-or-dare-card-game/id1553693490); Bevy's Liquor World; AI Baby Generator: Bevy.

**Web / Google Play:** no Bevy split-expense or payments app found. Bevy is also the well-known open-source **Bevy game engine** (Rust), which dominates developer search results.

**Trademarks (indexed mirrors)**
- BEVY, Bevy Labs, Inc. ([owner](https://trademarks.justia.com/owners/bevy-labs-inc-3886270)), serial 87238682: PaaS for event management (class 42 likely), filed 2016.
- BEVY, Lineage Labs ([owner](https://trademarks.justia.com/owners/lineage-labs-inc-3006396)), serial 86430932: photo-sharing software.
- [Bevy, Inc.](https://trademarkdir.com/owner/bevy-inc): classes 35 and 42. BEVY (Bevy Limited, classes 9/35/39) is dead. Many drink-related BEV- marks.
- EU/PL **not checked directly**.

**Meaning**
- EN: a group of people ("a bevy of friends"); UK slang *bevvy* = an alcoholic drink — on-theme for rounds, but a booze tilt. PL: none; read "BE-vy" (y as in *być*), natural. DE: none. NO/SV: none.

**Verdict:** a funded, established "Bevy" for group/community events owns bevy.com and BEVY marks in software; plus Bevy Engine. Drop.
