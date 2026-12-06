# Quick screen K: Nordic-sounding names with a middle "o"

Fast filter, not clearance. Date checked for every item: **2026-12-05**. Goal: alternatives to Rimbli that let the whole symbol (the open-top square with the tilted block dropping in, `provenance.md`) stand in for the letter **o** inside the wordmark. This round tries Norwegian/Swedish/Danish words and Nordic-looking coinages that English and Polish speakers can still say. A parallel round J covers English-sounding names.

**Name filters:** at most 7 letters, ideally 2 syllables, no å/ø/æ, **exactly one `o`**, which is neither the first nor the last letter (no `oo`). Names already in `name-longlist*.md` and `quick-screen-A…I.md` are not repeated. Kept away from Splid, Spleis, Vipps, Quitt/Quitts/Kwitsy/KWIT, Splitwise, Tricount, Settle Up, SumUp, Rimbli, Heisan and Delvik, and from the cliché list in `brief.md`.

## Method

1. **Brainstorm:** 110 names: real Nordic words (meeting place, inn, pot, block, fun, accept, sunny, pal) and Nordic-looking coinages (`-vik`, `-dal`, `-by`, `-sen`, `-heim`, `-li`).
2. **`.app` first:** Google Registry RDAP (`pubapi.registry.google/rdap/domain/<name>.app`, 404 = unregistered). HTTP 429 answers were re-queried after a pause. Names with `.app` taken were cut. "Free" means unregistered; premium pricing was not checked. For the top names `get<name>.app` was also checked.
3. **`.com`:** `whois -h whois.verisign-grs.com`, then an HTTP fetch to see whether the domain is in use.
4. **App Store:** iTunes Search API, `entity=software`, `limit=25`, storefronts `us`, `pl`, `no`. Titles containing the name or its first 4–5 letters were recorded.
5. **Web, Google Play and trademarks:** web searches for the name with app/software/company/trademark, which also surface indexed Play listings and trademark mirrors (Justia, Markinton, Trademarkdir). TMview, EUIPO, UPRP, WIPO and Patentstyret were **not** checked, so a miss here does not mean a name is clear.
6. **Meaning:** Norwegian meanings were checked in Bokmål/Nynorsk through the ordbokene.no API (`ord.uib.no`): *torg*, *kro*, *kloss*, *pott*, *godta*, *fonn*. SAOL/SO (svenska.se) did not answer machine queries, so Swedish (*skoja*), Danish, EN, PL and DE were checked from knowledge. Polish was checked for case forms of common nouns and first names and for near-spellings of everyday words (the Rondli/Lindy lesson).
7. **Symbol-as-o fit:** the symbol is a square with round outer corners, a centred gap in the top bar and a block tilted −15° sitting in it. As an `o` it reads best between straight-sided letters (l, d, t, k, r, T) at x-height, and worse between round letters (c, e, a, g), where the square looks like a different typeface.

Risk: **LOW** = no same-field or same-name software found and `.app` free. **MEDIUM** = a namesake or one-letter neighbour in adjacent software, or a meaning or pronunciation caveat. **HIGH** = a same-name or near-identical app in social, travel or finance, or a bad meaning.

## Cut on the `.app` domain (registered)

Lomvi, Solvik, Solvi, Nordly, Torget, Bolig, Bordi, Bordet, Koia, Lomme, Lommi, Holmi, Holma, Tolvi, Torvik, Kopla, Koppla, Solli, Torli, Tomta, Kolbi, Fjordi, Domvi, Godis, Hopsa, Hoppsan, Morna, Lova, Lovar, Koppi, Toppen, Toppi, Torvi, Tovik, Rovik, Tolvik, Novik, Flott, Flotti, Kloss, Kollekt, Boks, Tokt, Solby, Lovdal, Fordi, Bolk, Tolka, Torva, Solig, Solrik, Trofa, Kloki, Hoppas (54 names). As in rounds I and 2, almost every real Nordic word of 4–6 letters with an `o` is registered.

## Cut on sight (`.app` free, not screened further)

| Name | Idea | Reason for the cut |
|---|---|---|
| Brovik / Holvik / Ronvik / Mosvik / Rosvik / Bovik / Rolvik / Kolvik / Lovik / Nolvik / Fosvik / Bolvik / Sorvik / Lomvik / Holdvik / Lottvik | `-vik` ("bay") coinages; Brovik = "bridge bay", Lottvik = "share bay" | Same pattern and ending as round I's **Delvik**, which the brief says to stay away from |
| Kosen | NO *kosen* = "the cosiness" | EN *cozen* = to cheat, the worst meaning for a money app. Also Japanese *kōsen* (technical college) |
| Holdet | DA *holdet* = "the team" | **Holded** (invoicing/accounting app, Holded Technologies) is one letter off in finance; Holdet.dk is a known Danish fantasy-sports game; *Hold'em* poker floods the store |
| Polare | SV *polare* = pal, buddy | **Polare** (Utilities, Polare AI Ltd.) is an identical app; Polar (finance software) and Polarr nearby; EN reads "polar" |
| Potten | NO *potten* = "the pot", the kitty to share ("pengesum til fordeling") | Strong meaning, but EN rhymes it with "rotten", search drowns in *Potter*, and the *pot-* family was already worked through (Potkin, Potbit, Potwick) |
| Bolli | NO *bolle* = sweet bun | EN hears *bollocks* / *Bolly* |
| Hovli | NO *hov* = pagan temple, court | EN hears "hovel" |
| Tokig | SV *tokig* = crazy, silly | Negative for an app that handles money |
| Kofti | SV/PL *kofta* = cardigan | PL reads it as a garment ("kofty") |
| Lodda / Loddi | NO *lodde* = capelin (fish); *lodd* = lot, share | Fish meaning dominates; Loddi reads as a nickname |
| Fonna / Fonni | NO *fonn* = snowdrift, glacier (Folgefonna) | Cold, no link to friends; Fonn AS (construction software, Access Group) is a near-namesake |
| Tofta / Tofti | NO/SV *toft* = house plot | EN hears "toffee"; Lofti was used in an earlier round |
| Skodal | `-dal` coinage | Reads as Škoda |
| Kolby / Holmby / Holsen / Torheim / Bodal / Kordal / Mosdal | Place-name coinages | Read as surnames or places (Colby cheese, Holmby Hills); no warmth |
| Brovi / Brolin / Rolvi / Lodvi / Somli / Skovli | Short coinages | Brolin is a well-known surname; the rest have no meaning and weak sound |
| Fjordy | EN-style "fjord-y" | PL *fiordy* = "fjords" (nominative plural), and fjords are a tourism cliché |
| Godbit | SV/NO *godbit* = treat, titbit | EN reads "God bit"; 6 letters but 2 awkward parts |
| Kroen | Second form of *kro* (inn) | Kept as a fallback spelling of Kroa |
| Torga | Variant of Torgi | Miguel Torga (poet); TORGA.KZ business app in the NO store; PL near *torba* (bag) |
| Skojig / Skojis | SV *skojig* = fun, funny | EN cannot read `-jig`/`-jis` reliably; Skoja is the cleaner form |

## Screened names (`.app` free)

| Name | Meaning / feel | EN / PL reading | .app | .com | App Store / web / trademarks | Risk | Symbol-as-o fit |
|---|---|---|---|---|---|---|---|
| **Torgi** | From NO/SV *torg* = town square, marketplace (ordbokene: "møtes på torget", meet at the square). The square where friends meet; the symbol *is* a square | TOR-gee (some EN say TOR-jee) / TOR-gi | **free**; `gettorgi.app` free | taken (2015), no response | No Torgi app (US/PL/NO). **Etorgi** (iOS, BY) and Russian *торги* (= auctions, public tenders; torgi.gov.ru) share the string. **TORGO** (US, class 9 software, construction forms) is one letter off | **MEDIUM**: the Russian "auctions/tenders" reading puts it near commerce, plus TORGO in class 9 | Good: T's crossbar overhangs the square, `r` sits flat against it. Still reads "Torgi" |
| **Kroa** | NO/DA *kro* = inn, small restaurant; *kroa* = "the inn" (ordbokene: "spise middag på kroa"). Verb *kro seg* = to bask, show contentment. Dinner with friends, then the bill | KRO-uh / KRO-a | **free**; `getkroa.app` free | taken (2002), parked at goldname.com (probably for sale) | No Kroa app. Nearest: KroaDreim (Productivity), KROO (US class 9, pending), KROYA (food) | **LOW–MEDIUM**: clean in software; PL readers may hear *krowa* (cow) | Fair: `r` before and `a` after; the round `a` next to a square o is the weakest pairing, but the name is short enough to carry it |
| **Klossi** | From NO/SV *kloss* = block (wooden/plastic toy block, ordbokene). The tilted block in the symbol is a *kloss*. Also adverb *kloss* = right next to | KLOSS-ee / KLOS-si | **free**; `getklossi.app` free | taken (2018), no response | No app, brand or trademark found | **LOW**: cleanest result. Minor: DE *Kloß* = dumpling, NO *kloss* also "clumsy person" (*klossete*); PL near *kłos* (ear of grain), harmless | Very good: `l` and `s` are both narrow and straight-ish, so the square o stands out without breaking the word |
| Skoja | SV *skoja* = to joke, kid around (*skoj* = fun). Light and friendly | SKO-yuh (EN may say sko-JAH) / SKO-ja | **free**; `getskoja.app` free | taken (2020), in use (site content not identified) | No app or brand found (Skoah skincare app nearest) | **MEDIUM**: EN `j` reading unstable; "just kidding" is a weak promise for a money app | Good: `k` and `j` are angular, the square fits; the `j` descender balances the block |
| Godta | NO *godta* = to accept, agree to (ordbokene: "de godtok forslaget"). "Accepted" fits settling up | GOD-tuh / GOD-ta | **free** | taken (2026-05), new | No app or brand found | **MEDIUM**: EN reads "God" or "gotta"; religious echo | Fair: square between round `G` and `d` bowl looks foreign |
| Skogli | NO *skog* = forest + `-li` (hillside); real farm name and surname | SKOG-lee / SKOG-li | **free** | taken (2000) | No app; Skogluft (plant walls) nearest | **LOW–MEDIUM**: reads as a surname; no link to friends or money | Fair: `k`-o-`g`, the `g` is round |
| Nordli | NO place name and surname (*nord* = north + *li*) | NORD-lee / NORD-li | **free** | taken (1998) | No app; Nordli Consulting AS (IT, NO) | **MEDIUM**: surname; Nordly `.app` taken; generic "Nordic" feel | Good: `N`-o-`r` straight sides |
| Tordal | Real NO place (Telemark): *Tor* + *dal* (valley) | TOR-dahl / TOR-dal | **free** | taken (2015) | No app | **LOW–MEDIUM**: place/surname, no meaning for users | Good: `T`-o-`r`, same as Torgi |

Polish inflection check for the screened names: none is a case form of a common Polish noun or first name. Near-spellings noted: Kroa ~ *krowa* (cow), Klossi ~ *kłos* (ear of grain), Torgi ~ *targi* (trade fairs). None has an unintended meaning in EN, DE, NO, SV or DA beyond the notes above.

## Top 3

1. **Klossi**: the Norwegian/Swedish word *kloss* means exactly what the symbol shows, a building block, so the name and the mark tell one story: the last *kloss* dropping into place, and then everyone is even. It is warm and playful (*friendly, not childish*), says nothing about money (*fair, not preachy*), and had no app, web or trademark hit. Six letters, two syllables, and the square `o` sits between the straight `l` and the narrow `s`, the best symbol fit of the round. Doubts: German *Kloß* (dumpling) and NO *klossete* (clumsy) are mild; `.com` is registered but does not resolve. **LOW.**
2. **Torgi**: from *torg*, the town square where people meet. The symbol is literally a square, so the wordmark can say "square" twice. Doubts: Russian *торги* means auctions and public tenders, and TORGO is a class 9 software mark one letter away; English readers may soften the `g`. **MEDIUM.**
3. **Kroa**: "the inn" in Norwegian and Danish, where friends eat together and the bill arrives; *kro seg* means to bask contentedly. Four letters, the shortest name in the round, and `.com` is parked, probably for sale. Doubts: Polish readers may hear *krowa* (cow), worth a quick reading test; a round `a` after the square `o` is the weakest pairing. **LOW–MEDIUM.**

Runner-up: **Skoja** ("to joke", Swedish), friendly but with an unstable English `j`.

## Next steps if one is picked

- Register `<name>.app` and `get<name>.app` now; earlier rounds showed new namesakes appearing within weeks.
- Run a deep screen in the style of `deep-screen-rimbli.md`: query the USPTO backend directly; TMview/EUIPO, **Patentstyret (NO)**, PRV (SE) and UPRP in classes 9/36/42; one-letter neighbours (Klossi: Kloss, Klossy, Glossi; Torgi: Torgo, Torga, Etorgi; Kroa: Kroo, Krova, Kroya).
- Reading test with Polish and English speakers (Kroa vs *krowa*; TOR-gee vs TOR-jee).
- Render the wordmark with the symbol as the `o` before deciding; the fit notes above are judged from letter shapes, not renders.
