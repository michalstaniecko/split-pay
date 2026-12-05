# Quick screen J: English-sounding names with a middle "o"

Fast filter, not clearance. Date checked for every item: **2026-12-05**. Goal: alternatives to Rimbli under a new constraint from the owner. The name must have **one "o" in a middle position**, so that the whole logo symbol can replace that "o" in the wordmark. This round tries English-sounding names. A parallel round K tries Nordic-sounding names. Names from `name-longlist*.md` and `quick-screen-A…I.md` are not repeated. Those already include Jolly, Cobber, Covey, Crony, Potkin, Potwick, Pottle, Potbit, Pocklet, Sortit, Lofti, Bondli, Frolli, Rolli, Tondi, Holdi, Splot and Floato.

## The symbol as an "o"

From `brand/provenance.md`: the symbol is a square loop, 176 units on a side, with round outer corners (r 16) and sharp inner corners. The top bar has a centred gap. A 60-unit block, tilted −15°, sits just below the gap, as if it were dropping in. For the symbol to replace an "o":

- **Lowercase:** the symbol is scaled to x-height. Its square outline is the only square letter among round bowls. Narrow letters next to it (l, t, i, f) and tall ascenders frame it well. Wide round letters next to it (b, d, p) make it look like a different font.
- **Open top:** the gap faces up. A capital T or F directly before the "o" puts a crossbar over the gap, which crowds the block. An x-height letter or a plain stem before it leaves the gap clear.
- **Reading:** a square "o" can be misread as "0", "D" or "□". It is safest when the rest of the word spells out the "o" (a familiar English pattern such as *-ot-*, *-ol-*), and weakest in names that depend on the "o" being recognised.

## Method

1. **Brainstorm:** 135 names. Filters: 7 letters or fewer, two syllables (a few one-syllable words were kept), exactly one "o", not the first or last letter, no "oo". Sources: English and British/Australian slang words (*brolly*, *wodge*, *bonzer*, *doddle*), and coinages that join a money or group word (*pot*, *lot*, *tot up*, *float*, *sort*, *dosh*, *Dutch*) to an English-looking ending (*-by*, *-sy*, *-ley*, *-in*). Names with an "o" that English reads as "uh" (*mon-*, *com-*, *dov-*, *wo-*) or "ow" were left out.
2. **`.app` first:** Google Registry RDAP (`pubapi.registry.google/rdap/domain/<name>.app`, 404 = unregistered). Names hit by HTTP 429 were re-queried after a pause. Names with `.app` taken were cut without further checks. "Free" means unregistered. Premium pricing was not checked.
3. **`.com`:** `whois -h whois.verisign-grs.com`, then an HTTP fetch to see whether the domain is in use. For the top names, `get<name>.app` was also checked.
4. **App Store:** iTunes Search API, `entity=software`, `limit=25`, in the `us`, `pl` and `gb` storefronts. Titles containing the first five letters of the name were recorded.
5. **Trademarks:** direct queries to the USPTO search backend (`tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch`, word marks) for the screened names and some one-letter variants. Web searches for "<name> app", plus company and trademark terms. Google Play was covered only through indexed search results. TMview, EUIPO, UPRP and WIPO were **not** checked, so a miss here does not mean a name is clear.
6. **Meaning:** EN, PL, DE and NO were checked from knowledge. Polish was checked for inflected forms of common nouns and first names (the Rondli/Lindy lesson) and for the Polish reading of each spelling.

Risk: **LOW** = no same-field or same-name software found and `.app` free. **MEDIUM** = a namesake or one-letter neighbour in adjacent software, or a meaning or pronunciation caveat. **HIGH** = a same-name or near-identical app in social, travel or finance, a strong registered mark, or a bad meaning.

## Cut on the `.app` domain (registered)

Doddle, Tolby, Tolli, Potsy, Lotsy, Jotsy, Tobbin, Dobbin, Bodkin, Woggle, Noddle, Toddly, Sorted, Sortly, Sortee, Tolver, Bonsy, Morly, Norby, Jolter, Bodli, Moppet, Dollop, Bopsy, Cosset, Softly, Softa, Torby, Torvin, Loftly, Bothy, Noggin, Lolly, Notchy, Posse, Rota, Poddle, Jonty, Dotsy, Lotsa, Totsum, Totsy, Tollan, Hoddle, Plotsy, Lotwin, Corby, Morsel, Morsy, Dotly, Lotli, Bonnie, Rotsy, Coddy, Chocka, Noshly, Conker, Bosun, Sorbet, Scone, Toffee, Folksy, Cockle, Postie, Kobold, Plover, Knotty, Dorbi, Bonfire, Wonky, Pockly, Lockly, Solvy, Solvly, Solvin, Solvet, Lotsby, Morra, Tolly, Kotti, Evon (81 names). As in earlier rounds, every real English word of 4–6 letters that suits the brand is registered, except *brolly*, *wodge* and *bonzer*.

## Cut on sight (`.app` free, not screened further)

| Name | Idea | Reason for the cut |
|---|---|---|
| Gobbet | EN *gobbet* = a lump of raw flesh | Bad meaning |
| Tonsil | — | Body part |
| Fobsy | *fob* | EN *fob off* = to cheat someone |
| Codsy / Codley / Codlin | *cod* | Fish. *Codswallop* = nonsense. Codley `.com` was registered in 2026-03 |
| Borley | — | Borley Rectory, "the most haunted house in England" |
| Holby | — | The BBC hospital drama *Holby City* |
| Kolby / Kolvin / Morvin | — | First names or near-names (Colby, Kelvin, Marvin) with no meaning |
| Plonky | UK *plonk* = cheap wine | Drinking connotation, clumsy |
| Wodge | UK *wodge* = a large chunk | One syllable. PL readers see *wodze* (reins) and *wódz* (chief), and say "VOD-geh" |
| Poshly | *posh* | Snobbish. PL has no native "sh" reading |
| Jolby / Jotby | *jolly*, *jot* | PL reads `j` as "y" ("YOL-by"), the Jindi problem from round 3. Jolby `.com` is a design studio |
| Knotby | *knot* | Silent `k` in EN, spoken `k` in PL |
| Tofty / Togsy / Tolsby / Folbin / Rocklet / Toddin / Sockett / Chipot / Tolbie / Doshby | Assorted coinages | Clumsy or meaningless. Folbin ends in *bin* (rubbish). Sockett is a surname |
| Polby | PL *pół* = half | Reads as "Pol" (Polish, or a politician) |
| Potby / Potley | *pot* = shared kitty, *potluck* | PL *pot* = sweat. EN *pot* = cannabis. Potley `.com` is registered (2015) |
| Tolvin | *toll* | **Tolvin is a brand name of the antidepressant mianserin** (Organon) |

## Screened names (`.app` free)

| Name | Meaning / feel | EN / PL reading | .app | .com | App Store / web / trademarks | Risk | Symbol-as-o fit |
|---|---|---|---|---|---|---|---|
| **Flotsy** | Coinage. A **float** is the shared cash a group or a till starts with. NO/SV *flott* = great, fine. DE *flott* = smart, quick. EN *-sy* as in *tipsy*, *cosy* | FLOT-see (some EN readers may say FLOAT-see; both keep a real o) / FLOT-sy, the same | **free**; `getflotsy.app` free | taken (2019), no content | No app (US/PL/GB, 0 results). Nearest: Flots (productivity app, 2026-01), Floty (stopwatch), Float Sort (game). USPTO: no FLOTSY, FLOTSI or FLOTZY | **LOW–MEDIUM**: clean, but EN may hear *flotsam* (floating wreckage) | Good: `fl▢tsy`. The `l` and `t` stems frame a square at x-height, and the gap stays clear. The `fl-t` pattern spells out the o even if the square is unusual |
| **Tolsy** | Coinage. DE *toll* = great, awesome. EN *toll* = a charge (road toll), NO *toll* = customs duty | TOHL-see (from *toll*) or TOL-see / TOL-sy | **free**; `gettolsy.app` free | taken (2015), HTTP 403 | No app (US/PL/GB). No web hits. USPTO: no TOLSY or TOLSEY | **LOW–MEDIUM**: clean, but the EN and NO meaning of *toll* is a fee, which is a poor fit for a money app | Weak in title case: the capital T's crossbar sits over the open gap. Fine in lowercase (`t▢lsy`) and caps |
| **Sorby** | Echoes UK *sorted* (= settled, done) and *sort out*. Also a surname and a Swedish place (Sörby) | SOR-bee / SOR-by | **free**; `getsorby.app` free | taken (1999): Sörby Handelsträdgård, a Swedish garden nursery | No app. **ROBERT SORBY** (UK woodturning tools, US cl. 7/8), **SORBY** (Guatemala, food, cl. 30), SORBY ADAMS (wine). Sortsy (Irish tradespeople app) is a one-letter neighbour | **MEDIUM**: live marks outside software, a surname, and a neighbour app | Good: `s▢rby`. x-height letters on both sides. The `b` bowl next to the square is the only clash |
| Kobbin | Coinage, echoes *robin* and *cob* | KOB-in / KOB-bin | **free** | taken (2009), no content | No app with the name. **Kobin** (Shopping, furniture, 2024) and **KOBIN** (live US mark, Kobin LLC, cl. 42) are one letter off | **MEDIUM**: a one-letter neighbour with a software mark, and no meaning | Fair: `K▢bbin`. The square sits between the K diagonals and two round `b` bowls, so it reads as a different font |
| Totby | Coinage from UK *tot up* = add up | TOT-bee / TOT-by | **free** | taken (2007), no response | No app. USPTO: no TOTBY. Baby apps Totly, Tottli and Toby are nearby | **MEDIUM–HIGH**: **DE *tot* = dead**. EN *tot* = toddler | Good: `t▢tby` |
| Hotsy | From *hotsy-totsy* = all fine, in good order | HOT-see / HOT-sy | **free** | taken (1996): **Hotsy**, Kärcher's pressure-washer brand | No app. **HOTSY** live US marks (Kärcher North America, cl. 3/7). HOTSY TOTSY (dead) in cl. 9 | **HIGH**: a known brand, and EN *hot* = sexy | Good: `H▢tsy` (the H stems frame the square) |
| Bonzer | Australian slang = excellent | BON-zuh / BON-zer | **free** | taken (1997) | **Bonzer** (Business, Bonzer LLC) in the App Store. **BONZER** live US mark of Mitchell & Cooper, incl. cl. 9 | **HIGH**: a same-name app and a live class 9 mark | Fair: `B▢nzer` |
| Brolly | UK *brolly* = umbrella (cover for everyone) | BROL-ee / BROL-ly | **free** | taken (1998) | **Brolly**, a UK insurance app (insurtech, AXA/LV= partners, a known logo dispute with Travelers). Brolly-named apps in several genres | **HIGH**: a finance-adjacent app with the same name | Good: `br▢lly` |
| Lotby | *lot* = a share; *draw lots* = fair | LOT-bee / LOT-by | **free** | taken (2000), no content | **LOTBI: Your AI That Remembers** (Productivity) is one letter off | **MEDIUM–HIGH**: neighbour app. PL *LOT* = the national airline, and *lot* = a flight | Good: `l▢tby` |
| Dotchy | From *going Dutch* (each pays their own share) | DOTCH-ee / PL reads `ch` as /x/: "DOT-hy" | **free** | **free** (the only `.com` free in the round) | **Dotchii** (Lifestyle) and **DotChi?** (JP shopping app; Japanese *dotchi* = "which one") are neighbours. USPTO: no DOTCHY | **MEDIUM**: the EN and PL readings differ, and neighbour apps exist | Good: `d▢tchy`, but the `d` bowl sits next to the square |
| Bobsy | *bits and bobs* | BOB-see / BOB-sy | **free** | taken (2000), no content | No app with the name. The *Bobbsey Twins* children's books | **MEDIUM**: childish (fails *friendly, not childish*) | Fair: `B▢bsy` |

Polish inflection check for the screened names: none is a case form of a common Polish noun or first name. *Flota* (fleet) has the forms *floty* and *flocie*, not *flotsy*. Lotby touches *lot* (flight, LOT airline), and Dotchy has an unstable Polish reading. DE: *flott* (positive), *toll* (positive), *tot* (dead, Totby). NO: *flott* (positive), *toll* (customs duty).

## Top 3

1. **Flotsy**: a *float* is the pot of shared cash a group starts with, and *flott* means "great, fine" in Norwegian and Swedish, and "smart, quick" in German. It sounds light and friendly without saying "money" (*friendly, not childish*; *light, not flimsy*), and it stays out of the quit/even/split field. Two syllables, six letters. The "o" sits between two stems (`fl▢tsy`), the best frame for the square symbol in this round, and `fl-t` spells out the o even when the square looks unusual. No app, web or USPTO hit for the exact name. Doubts: EN readers may think of *flotsam*, and some may say FLOAT-see. `.com` is registered but unused. **LOW–MEDIUM.**
2. **Tolsy**: German *toll* = "great!". It sounds cosy (*tipsy*, *cosy*) and has no store, web or USPTO hits. Doubts: in English and Norwegian, *toll* is a fee you pay, a weak note for a money app, and in title case the capital T's crossbar crowds the symbol's open top. `.com` is registered. **LOW–MEDIUM.**
3. **Sorby**: echoes UK *sorted* ("all sorted" = settled), the right end state for a settle-up, without the quit/even field (*fair, not preachy*). It reads the same in EN and PL, and `s▢rby` puts the square between x-height letters. Doubts: it is a surname and a Swedish place, ROBERT SORBY (tools) and SORBY (food) are live marks outside software, and the `.com` belongs to a Swedish garden nursery. **MEDIUM.**

Runner-up: **Dotchy** (*going Dutch*), the only name with both `.app` and `.com` free. Its Polish reading ("DOT-hy") and the Japanese *dotchi* apps hold it back.

**Surprises:** *brolly* (`.app` free) is a live UK insurance app. *Tolvin* is an antidepressant brand. *Hotsy* is Kärcher's pressure-washer brand. Most free names have a registered but empty `.com`.

## Next steps if one is picked

- Register `<name>.app` (and `get<name>.app`) now. Recent rounds showed new namesakes appearing within weeks.
- Run a deep screen in the style of `deep-screen-rimbli.md`: TMview/EUIPO and UPRP in classes 9/36/42, and one-letter neighbours (Flotsy: Flots, Floty, Flotzy, Flossy; Tolsy: Tolsi, Tollsy, Tipsy; Sorby: Sortsy, Sorbi, Sorbie).
- Render the wordmark with the symbol in place of the "o" at 16–32 px before deciding, to check that a square "o" is not read as "0" or "D".
- Run a reading test with Polish and English speakers (FLOT-see vs FLOAT-see; TOL-see vs TOHL-see; whether Flotsy suggests *flotsam*).
