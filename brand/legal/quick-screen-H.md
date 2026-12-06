# Quick screen H: English-sounding coinages (one alternative to Rimbli)

Fast filter, not clearance. Date checked for every item: **2026-12-05**. Context: `brand/brief.md`, `screen.md` (why Kwitz died), `name-candidates.md`. No name from `name-longlist*.md` or `quick-screen-A…G.md` is repeated. A parallel Nordic-sounding round is in `quick-screen-I.md`.

Goal: one more name to compare against **Rimbli**. Brief for this round: sounds and reads naturally English (coined or twisted real word), 2 syllables, at most 7 letters, same pronunciation in EN and PL, no meaning in EN/PL/DE/NO (including Polish inflected forms), away from the quit/quits/kwit/even field and from Quitt, Quitts, Kwitsy, KWIT, Splitwise, Tricount, Settle Up, Splid and Rimbli. Nice to have: an `i` for the tilted-block i-dot.

## Method

1. **Generation:** 162 coinages, mostly English word-building patterns rather than the `-i`/`-o` endings of round 3: diminutive `-let` / `-it` / `-bit` / `-kin` (Tabbit, Chiplet, Sumkin) and English place-name/surname shapes `-wick` / `-well` (Tidwick, Tabwick). Roots taken from splitting vocabulary that is *not* quits/even: *tab*, *chip in*, *kitty*, *pot*, *sum*, *kin*, *mate*, *pal*, *dibs*, *halve*. Endings in `-y` were avoided (Polish reads `y` as /ɨ/, the Lindy lesson); `w` and `ch` were kept only where the Polish reading stays close.
2. **`.app` first:** Google Registry RDAP (`https://pubapi.registry.google/rdap/domain/<name>.app`), 404 = unregistered. The registry rate-limits (HTTP 429); limited names were retried with back-off until a 200/404 came back. **73 of 162 had `.app` free.** Every name with `.app` taken was dropped.
3. **`.com`:** `whois -h whois.verisign-grs.com`. **All 17 `.com` names checked were registered**; an HTTP fetch separated live sites from parked/for-sale ones.
4. **Apple App Store:** iTunes Search API, `entity=software`, `limit=25`, `country=us` and `country=pl`, filtered to titles containing the name's first or last four letters.
5. **Google Play, web and trademarks:** web search for the name with "app", "software", "company", "trademark". Hits come from indexed USPTO mirrors (Justia, Markinton, Trademarkdir) and the UK IPO Trade Mark Journal. Google Play was covered only through indexed results. TMview, EUIPO, UPRP and WIPO were **not queried** (JavaScript / CAPTCHA, see `screen.md`). A miss does not mean a name is clear.
6. **Meaning:** EN, PL (incl. genitive/plural/diminutive forms and the native reading), DE, NO.

Risk: **LOW** = no same-name or one-letter software/finance neighbour found, no bad meaning. **MEDIUM** = one-letter neighbour in software, or a weak meaning issue. **HIGH** = same-name app/company in software or finance, a famous near-mark, or a bad meaning.

## Domain-stage cuts (`.app` taken, 89 names)

Tabbit, Dibbly, Dibbit, Dibsy, Tiltly, Tilto, Pitchly, Mintly, Bindle, Bimble, Wimble, Linkit, Wingit, Bitwell, Pocklet, Twiddly, Brickle, Squidge, Halvsy, Tabsy, Tabble, Mendly, Peppit, Zibble, Zippet, Plinket, Glintly, Chumly, Crumbit, Tippit, Kettly, Pinchly, Nibblet, Bitlet, Sharely, Mimble, Brimly, Frimble, Tillit, Kibbit, Timbly, Finchly, Winkly, Tumbly, Hobbit, Minnet, Kippit, Nimlet, Simlet, Fimble, Limble, Trindle, Tinket, Linket, Kinnit, Finnit, Linnit, Nibbit, Sortit, Callit, Mendit, Fixit, Neatli, Tabbin, Tabbly, Divvit, Halvit, Chipit, Pitchit, Poolit, Crewbit, Tidyo, Kittle, Wedget, Pottle, Pennit, Bennit, Minnit, Tippin, Kinlet, Finlet, Tibbit, Bitkin, Tabkin, Tablit, Billit, Tabbo, Tabli. (Raw RDAP output not kept in the repo.)

Lesson repeated from round 3: the *meaningful* coinages (Tabbit, Dibbit, Sortit, Halvit, Divvit, Tabkin) were all taken. Free `.app` names cluster in the less obvious combinations.

## Every `.app`-free name and why it was cut or kept

| Name | .app | .com | Cut / kept | Reason |
|---|---|---|---|---|
| Chiplet | free | — | cut | Real semiconductor term; crowded in class 9 |
| Kitbit | free | — | cut | One letter from **Fitbit** (famous class 9 mark) |
| Whitly | free | — | cut | Surname *Whitley*; PL reads "VIT-li"; ends in `-y` |
| Kindlet | free | — | cut | Echoes **Kindle** (Amazon) |
| Chumbit | free | — | cut | PL reads `ch` as /x/: "HUM-bit" |
| Chipwell | free | — | cut | 8 letters |
| Wiglet | free | — | cut | Real word (small wig) |
| Bricket | free | — | cut | Clunky; no fit |
| Tumbit | free | — | cut | "tummy"; childish |
| Pivlet | free | — | cut | Weak; PL "piw-" (beer) echo |
| Mitly | free | — | cut | Ends in `-y`; DE "mit" |
| Tindle | free | — | cut | One letter from **Tinder** |
| Dimbly / Dimble | free | — | cut | "dim" = stupid |
| Tibbet | free | — | cut | Reads as *Tibet* |
| Divlet | free | — | cut | Echoes **Divvy** (Bill.com expense cards, class 36) |
| Plimsy | free | — | cut | `-y` ending; "plimsoll" |
| Glimble | free | — | cut | Awkward cluster |
| Wibbly | free | — | cut | `-y` ending; "wibbly-wobbly" (unstable) |
| Libbit | free | — | cut | Echoes **Libby** (OverDrive reading app); "ribbit" |
| Nimbit | free | — | cut | Former music-commerce company Nimbit; near Nimbli (Rimbli neighbour) |
| Skimble | free | — | cut | "skimming" = fraud in finance |
| Fidlet | free | — | cut | "fiddle" = fraud (UK) |
| Kiplet | free | taken | cut | **Same-name app** "Kiplet: Check-In & Math" (Education, US/PL); DE *Kippe* = cigarette butt |
| Tidlet | free | taken | cut | **Same-name app** "Tidlet: Photo Cleaner & Tools" (Utilities, US/PL) |
| Lumbit | free | taken | cut | **Same-name app** "Lumbit: AI Idea Validator" (Business, US/PL) |
| Glimmet | free | taken | cut | Crowded "Glimmer" namespace (5+ apps, a medical app in DE) |
| Limbit, Kimbit, Rinkit, Binkit | free | taken (Limbit, Kimbit) | cut | No fit; "limbo", "binky" (pacifier, childish) |
| Fennit | free | taken (no response) | **kept** | See below |
| Timlet, Tiblet, Bimlet, Timble, Lindle, Frindle | free | — | cut | "thimble"; Lindle echoes Lindy; *Frindle* is a known children's book |
| Pinket | free | taken | kept for screen | See below |
| Finket | free | — | cut | Weak; "fink" = informer |
| Tillet | free | taken (no response) | kept for screen | See below |
| Kibblet | free | — | cut | "kibble" = dog food |
| Gibbit | free | — | cut | Reads as *gibbet* (gallows) |
| Squarit | free | — | cut | "square it" sits in the even/quits field; **Square** (Block) is a famous payments mark; PL "skwa-" |
| Tabbet | free | — | cut | "bet" = gambling |
| Kinbit | free | taken | kept for screen | See below |
| Matebit | free | — | cut | Three syllables in practice; PL "mate" = matte |
| Palbit | free | — | cut | PL *pal* = stake; weak |
| Tallit | free | — | cut | Jewish prayer shawl |
| Fairbit | free | taken | cut | PL reading unstable ("fa-ir-bit") |
| Potbit, Potkin, Potwick | free | taken (Potbit) | cut | PL *pot* = sweat; "Potkin" echoes *potknąć się* (to stumble) |
| Sharbit | free | — | cut | Reads like *sherbet*; PL "szar-" |
| Whipli | free | — | cut | "whip"; PL "vip-li" |
| Tidwell | free | taken | cut | Real surname (Tidwell); no `i` advantage over Tidwick |
| Minlet, Nibbet, Pebbet | free | — | cut | Weaker twins of names kept |
| Fitkin | free | — | cut | NO *fitte* (vulgar) is close to "fit-" |
| Pitkin | free | — | cut | Surname / Pitkin County; PL *PIT* = income-tax return |
| Mitkin | free | — | kept for screen | See below |
| Pebkin | free | — | cut | Weaker twin of Pebbit; "bumpkin" |
| Chipkin | free | taken, **live** | cut | `chipkin.com` = Chipkin Automation Systems (building-automation software); "Chipkins Puratos" app (Business); PL "HIP-kin" |
| Kindwick, Tallwick | free | — | cut | 8 letters |
| Finwick | free | — | cut | One letter from **Fenwick** (UK department store) |
| Pebbit | free | taken (no response) | **kept** | See below |
| Tidwick | free | taken (no response) | **kept** | See below |
| Tabwick | free | taken (Cloudflare, 2026-04-30, no response) | **kept** | See below |
| Tidkin | free | taken | **kept** | See below |
| Sumkin | free | taken, **for sale** (HugeDomains) | **kept** | See below |

## Survivors

| Name | Say (EN = PL) | .app | .com | App Store (US/PL) | Web / trademarks (indexed) | Meaning EN / PL / DE / NO | Risk |
|---|---|---|---|---|---|---|---|
| **Tabwick** | TAB-wick (PL "TAB-vik", close) | free | taken 2026-04-30 (Cloudflare, no site) | no hits | nothing found | EN *tab* = the bill ("put it on the tab") + *-wick* place-name shape (Warwick, Berwick). PL none. DE *Wick* is a P&G cold-remedy brand (class 5, unrelated). NO none (DA *tab* = loss, not a target language) | **LOW**: no namesake found; the 2026 `.com` registration is a fresh, unknown holder |
| **Sumkin** | SUM-kin | free | **for sale** (HugeDomains) | no hits | nothing exact; SUM-prefixed finance marks exist (SUMINDEX, SUMFULLY) but none close | EN *sum* + *kin* ("the sum among friends"); rhymes with *pumpkin*, echoes slang "sumpkin" (something). PL *sum* = catfish, no word; **reads like a Russian surname** (*Sumkin*, from *sumka* = bag). DE/NO none | **LOW–MEDIUM**: clean registers; the Russian-surname echo for PL/Eastern-European ears is the open question |
| **Pebbit** | PEB-bit | free | taken (no response) | no hits | **JEBBIT** (Jebbit Inc., marketing SaaS, US class 9/42) is one letter off; PEBBL (dead), Pebblio (UK cl. 9/42, 2026), Pebble (watch, guarded mark) | EN *pebble* + *-bit*; hobbit/rabbit cadence, warm and small. PL/DE/NO none | **MEDIUM**: Jebbit and the Pebble family are software marks nearby |
| **Fennit** | FEN-nit | free | taken (no response) | no hits | nothing close (FENNITU dead, cl. 21; FENNEX unrelated) | EN echoes *Bennett*, *fennel*, *fen*. No meaning in PL/DE/NO | **LOW**: cleanest found, but carries no meaning for the product |
| **Tidwick** | TID-wick | free | taken (no response) | no hits | nothing found | EN *tidy* + *-wick*; reads like an English village. NO *tid* = time. PL/DE none | **LOW**: clean, meaning faint |
| **Tidkin** | TID-kin | free | taken | no hits | nothing found | *tidy* + *kin*; NO *tid* = time. PL/DE none | **LOW**: clean but sounds like a surname; weak fit |
| **Kinbit** | KIN-bit | free | taken | "Kinbox" (Lifestyle) only | nothing found | *kin* + *bit*. PL *kino* echo, harmless | **LOW–MEDIUM**: reads slightly crypto ("-bit", cf. Coinbit) |
| **Mitkin** | MIT-kin | free | not checked | no hits | not searched beyond the store | "mitten"; DE *mit* = with. Weak | **LOW**, weak fit |
| **Pinket** | PIN-ket | free | taken | "PinkAngel" only | **TINKET** (Tinket Inc., scheduling software, US class 9) one letter off | EN *pink*; DE *Pinke* = colloquial "money" | **MEDIUM**: Tinket neighbour; colour-word reads gendered |
| **Tillet** | TIL-let | free | taken (no response) | no hits | **TILLIT** (Tillit Ltd., UK investing software, class 9/36) one letter off; **TILL** (pending, class 9/36/42) | EN *till* = cash register; surname. NO *tillit* = trust (that is the conflict too) | **HIGH**: finance-software neighbours one letter away |

One-letter neighbours (drop/swap/add) were checked only through the searches above; a fuller App Store sweep for the top 3 is a manual step.

## Top 3

1. **Tabwick**: the only survivor whose root says what the app does: the *tab* is the bill a group runs up, and *-wick* gives it the shape of an English place name (Warwick, Berwick), so it sounds settled and grown-up. *Friendly, not childish* and *confident, not loud*: a solid name, no cute suffix. *Clear, not cold*: "tab" is plain English. Weak spots: 7 letters (the limit); PL reads `w` as /v/ ("TAB-vik"), close enough to stay the same name; the `i` is in the middle of "wick", next to the `k` ascender, so the tilted block sits inside the word. `.com` was registered in April 2026 by an unknown holder.
2. **Sumkin**: warm and round. *sum* (the total) + *kin* (your people) is the product in two syllables, and it scans like *pumpkin*: *light, not flimsy*. Single `i`, at the end of the `k` stroke, a clean place for the block. Only name here with a **buyable `.com`** (HugeDomains). Open risk: to Polish ears it may read as a Russian surname (*Sumkin*); test with 5–10 PL speakers before choosing.
3. **Pebbit**: the most charming one: a pebble you pass between friends; small, even, smooth. Fits the Fresh theme best (*friendly*), possibly at the cost of *confident*. Same reading in EN and PL. MEDIUM because of Jebbit (marketing SaaS) and the guarded Pebble family; a class 9/42 register search is needed before it goes further.

Runner-up if all three fail: **Fennit** (the cleanest screen, LOW, but no meaning to carry the brand).

## Manual steps (if one of these is taken further)

- TMview / EUIPO / UPRP / WIPO word and phonetic search, classes 9, 36, 42: TABWICK, SUMKIN, PEBBIT plus JEBBIT, PEBBLE*, TABW*, SUMK*.
- App Store on a device (PL/GB/US/DE) and Google Play for each name and its one-letter neighbours (Tabwik, Tabick; Sumkit, Sumki, Sunkin; Jebbit, Pebbi, Pebbet).
- PL listening test for Sumkin (Russian-surname reading) and Tabwick (`w` as /v/).
- Register `tabwick.app` / `sumkin.app` / `pebbit.app` and check `.pl` / `.eu` if one is picked; ask HugeDomains for the `sumkin.com` price.
