# Quick screen M: English compounds and portmanteaus

Fast filter, not clearance. Date checked for every item: **2026-12-05**. Goal: names built from English phrases that describe the app ("square up", "all square", "even", "fair share", "chip in", "go halves", "owe", "settle", "pot", "kitty"), as compounds or blends with a twist, so that they stay distinctive. A parallel round L covers acronyms.

**Name filters:** at most 9 letters, readable by Polish speakers, no bad meaning in EN/PL/DE/NO (Polish case forms included). No "split" puns (`brief.md`), no `-wise` (Splitwise), no `quit-`/`kwit-` (`screen.md`), no bare `tab-` (Tab, Tabby, Tabwick and its family were worked through in earlier rounds). Names already in `name-longlist*.md` and `quick-screen-A…K.md` are not repeated (Chipin, Chipit, Chipkin, Chipwell, Fairbit, Fairli, Fairo, Halvit, Halvsy, Sharbit, Sharely, Squarit, Sortit and others). Bonus for a middle `i` or `o`, where the symbol (`provenance.md`) can replace the i-dot or the whole `o`.

## Method

1. **Brainstorm:** 132 names in two batches: plain compounds (Evenhand, Fairpot, Evenkeel), playground forms on the *halfsies/backsies* model (Squarsies, Fairsies, Evensies), blends (Squeven = square + even, Shalve = share + halve, Owebye = owe + bye), metaphors (Evenknot, Evenroost, Fairhive, Evenslate) and idioms (Fairdo from *fair do's*, Quidsin from *quids in*, Matesrate from *mates' rates*).
2. **`.app` first:** Google Registry RDAP (`pubapi.registry.google/rdap/domain/<name>.app`, 404 = unregistered). HTTP 429 answers were re-queried after a pause. "Free" means unregistered; premium pricing was not checked.
3. **`.com`:** `whois -h whois.verisign-grs.com`, then an HTTP fetch for the ones in play.
4. **App Store:** iTunes Search API, `entity=software`, storefronts `us`, `pl`, `gb`.
5. **Google Play:** public search page (`play.google.com/store/search?q=<name>&c=apps`, US, `hl=en`), result IDs read for an exact or near match.
6. **USPTO:** queried **directly** through the public search backend (`tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch`, JSON), word marks: exact, wildcard and fuzzy (`~1`, `~2`) for each survivor, live and dead. TMview, EUIPO, UPRP and WIPO were **not** checked.
7. **Web:** web search for each survivor (exact string, plus "app").
8. **Meaning:** EN, PL (case forms and near-spellings, Polish reading of `ch`, `w`, `y`, `qu`), DE and NO checked from knowledge.

Risk: **LOW** = no same-field or same-name software found and `.app` free. **MEDIUM** = a namesake or near neighbour in adjacent software, or a meaning or pronunciation caveat. **HIGH** = a same-name or near-identical app in finance or expense splitting, or a bad meaning. **Distinctiveness** is rated separately (low / medium / high): how far the name is from a plain description of the service, which decides how strong a trademark it can be.

## Cut on the `.app` domain (registered)

Evensies, Backsies, Halfsies, Evenhand, Fairhand, Evenkeel, Fairdos, Evenso, Evenout, Alleven, Owesome, Oweless, Oweno, Chippin, Pitchin, Chipmate, Fairmate, Fairpot, Kittyup, Clearslate, Fairpenny, Dutchly, Dutchie, Quidsin, Shoutsy, Roundsy, Tallyho, Fairround, Evenue, Fairbill, Evenbill, Squaredup, Evenwell, Sharewell, Squarely, Duesy, Fairlot, Fairoo, Evenloop, Fairloop, Evenfold, Fairfold, Fairnest, Fairloft, Owezy, Payven, Upsquare, Settlo, Evenzo, Evensy, Fairvo, Evinto, Evendo, Allevo, Tallio, Evenstitch, Settlefy, Sharepot, Evenhive (59 names). Every plain two-word compound of *even*/*fair*/*owe*/*chip* + a short English word that reads naturally was taken, including the obvious ones (Evenkeel, Evenhand, Evenout, Evensies).

## Cut on sight (`.app` free, not screened further)

| Name | Idea | Reason for the cut |
|---|---|---|
| Fairdo | *fair do's* (UK: a fair deal) | **Fairdos** (Jaspar Solutions Ltd, iOS, Finance) is a live expense-splitting app released **2026-11-11** ("Split what you spend together… The people you invite never sign up"), the same pitch as ours. Also **Fairdo** (FAIRDO LTD, iOS Business). HIGH |
| Fairknot | fair + knot | Reads "fair not" = *not fair* |
| Fairkit, Fairslate, Fairquid, Fairbo, Fairroost, Fairstitch, Kittyfair, Squidfair | fair + noun | The `fair-` prefix is now crowded in the category: **Fair: Split Bills With Friends** (iOS, Tapforged) and Fairdos are live splitters |
| Evenmate, Evenkit, Evenpot, Evenslate, Evenpenny, Evenround, Evenkin, Evenroo, Evenlot, Evennest, Evenloft | even + noun | `.app` free but `.com` registered in **2026** for every one of them (Evenroo and Oweloop on 2026-11-26): someone is registering `even-` compounds right now. Plain compounds, low distinctiveness |
| Oweloop, Oweaway | owe + loop/away | Plain; `.com` taken; owe-field busy (see Owebye) |
| Squarepot, Squareloop, Squarebit, Chipsquare, Halvsquare, Owlsquare, Quitsquare | square + noun | Block (Square Inc., class 9/36) owns the "Square" brand in payments; `square-` as the first element is unsafe. Halvsquare is 10 letters |
| Squarup, Squaroo, Squarsy, Squarknot, Squarerig | square-variants | Squarup reads as *Square Up* (Square Inc. phrase); Squaroo near SQUAROES (US reg., class 9); Squarsy is a weaker form of Squarsies; Squarknot/Squarerig awkward |
| Shalve | share + halve | EN reads "shelve" or "salve"; `.com` taken 2026 |
| Allsquo | all square | Unpronounceable ending |
| Matesrate, Crewsum, Billeven, Evenmint, Tieknot, Sharlo | compounds | `.com` taken; plain or ambiguous (Billeven reads "bill-even" or "Bill Even"; Evenmint near Mint) |
| Gohalvo, Halvgo | go halves | `halv-` already worked through (Halvit, Halvsy); Gohalvo reads as a surname |
| Chipsies, Chipinny | chip in | Chipsies = crisps; Chipinny reads "chippy" |
| Fairhive | fair + hive | `fair-` crowding (above); "Hive" is a common friend-plans app name (Hive: Fast Plans with Friends, Hiver) |
| Paidpot | paid + pot | EN *pot* = cannabis; PL *pot* = sweat |
| Kitty-, Dutch-, Quid- forms | — | Mostly taken; Dutch forms carry an ethnic stereotype |

## Screened names (`.app` free)

| Name | Derivation / feel | EN / PL reading | .app | .com | App Store / Play / web | USPTO (direct) | Risk | Distinctiveness | Symbol fit |
|---|---|---|---|---|---|---|---|---|---|
| **Squarsies** | *square (up)* + the playground suffix of *halfsies*, *backsies*, *dibsies*: "let's go squarsies". Kid-speak twist on "all square" | SKWAIR-zeez / "skłer-sis", PL readers know *square* | **free**; `getsquarsies.app` free | **free** | No app or web hit (us/pl/gb; Play US) | SQUARSIES: 0. Nearest: **HALFSIES** (US reg. 8307400, class 9, Cozy Seal Software, "software used for budgeting"), same `-sies` form, different first word. SQUARS (Virnect, 9/42, AR software), SQUAROES (9/28, toys) | **LOW–MEDIUM** (HALFSIES in class 9 shares the suffix and the money field, but not the distinctive part) | **Medium–high**: the word does not exist, but its meaning is obvious | Fair: one `i`, near the end (`s-i-e`), the i-dot can be the block. Bonus: the name says "square", and the symbol is a rounded square |
| **Chipino** | *chip in* + `-o`, Italian-sounding diminutive (*piccolino*). Warm, food-and-friends feel | chip-EE-no / PL "czi-PI-no" (some read `ch` as *h*: "hi-PI-no") | **free**; `getchipino.app` free | taken (2011, eNom): **"CHIPINO Project" by Howtronics**, an Arduino-compatible hobby board | No app (us/pl/gb; Play US). Web: only the Howtronics board | CHIPINO: AL CHIPINO (class 30, dead). `chipin*`: CHIPIN marks all **dead** (Caesars Interactive cl. 9, Kealoha cl. 42, chipin.com); CHIPINTELLI (cl. 9, chips) live | **LOW–MEDIUM** (hobby-electronics namesake on `.com`; poker-chip and food-store "chippy" noise in search) | **Medium**: *chip in* is descriptive, the `-ino` ending makes it ownable | Very good: two `i`s (2nd and 4th letters) and a final `o`; use the block on one i-dot or as the `o` |
| **Owebye** | *owe* + *bye*: "bye-bye, debts"; also reads "Oh, bye". Says the payoff (nobody owes) with a wave | OH-bye / PL "o-we-baj" or "o-be-baj", unstable | **free**; `getowebye.app` free | **free** | No exact hit. The owe-field is busy: **Oweview** and **Debes: Who owes me?** (iOS Finance), **Owy** (lend tracker), `com.achivo.oweapp` (Play), **Owee** (Product Hunt proposal for an expense splitter) | OWEBYE, OWE BYE, `owebye~1`: 0 | **MEDIUM** (owe- neighbours in Finance; PL reading unstable) | **High**: unexpected blend | Good: the leading `O` can be the whole symbol (block dropping in), no middle letter needed |
| Evenquid | *even* + *quid* (UK slang for a pound): "we're even, to the quid" | EE-ven-kwid / "ewen-kwid" | **free** | **free** | No app, Play or web hit | EVENQUID and `~1`: 0 | **LOW** | **Medium–high** | Fair: `i` near the end. *Quid* is British-only and is currency slang, close to cliché 2 (currency) in `brief.md` |
| Squeven | *square* + *even* blended | SKWEE-ven or SKWEV-en / "skwe-wen" | **free** | **free** | No app, Play or web hit | SQUEVEN: 0; `~1`: SQUEVEL (dead), QUEVEN (dead) | **LOW** | **High** | Poor: no `i` or `o`. Pronunciation is the problem: English readers do not agree on it |
| Doneven | *done* + *even* | DUN-EE-ven, or "Don Even" / "do-ne-wen" | **free** | taken (2023), no response | No app (stores show only "Done" to-do apps) | DONEVEN: 0; `~1`: SONEVEN (cl. 25/35, clothing) | **LOW** | **Medium** | Good: `o` second letter, between `D` and `n` |
| Evenknot | *even* + *knot* (tie up loose ends) | EE-ven-not / "ewen-knot" | **free** | taken (2025), redirects to an empty page | No hit | EVENKNOT: 0; `~1`: EVERKNOT (dead, jewelry) | **MEDIUM** (meaning) | **Medium** | Good: middle `o`. But it is heard as **"even not"**, i.e. *not even*, the opposite of the promise |
| Squadsum | *squad* + *sum* | SKWOD-sum / "skwad-sum" (PL *sum* = catfish, harmless) | **free** | **free** | No hit | SQUADSUM: 0; `~1`: QUADSUM (dead, games) | **LOW** | **Low–medium**: close to a description | Poor: no `i` or `o` |
| Evenroost | *even* + *roost* (the flock settles home) | EE-ven-roost / "ewen-rust" | **free** | **free** | No hit | EVENROOST, `~1`: 0 | **MEDIUM** (meaning) | **Medium** | Fair: `oo`, one of two would be the symbol. Idiom "come home to roost" means a bad deed's consequences return |

Polish inflection check for the screened names: none is a case form of a common Polish noun or first name. Near-spellings noted: Squarsies ~ *skwarki* (pork cracklings), distant; Squadsum contains *sum* (catfish). German and Norwegian: no meanings found. Chipino: *chip* also reads as poker chip; the Caesars CHIPIN mark was in social gaming (dead).

## Top 3

1. **Squarsies**: built like *halfsies* and *backsies*, the words kids use to call a deal fair, but on *square*: "we're squarsies" = we're all square. It is friendly without being childish, says the payoff (even, settled) instead of the debt, and does not mention splitting. `.app`, `get…app` and `.com` are all free. The name says "square", and the symbol is a square frame, so mark and word tell one story. Doubts: HALFSIES is a registered US class 9 mark for budgeting software, with the same `-sies` form; 9 letters is the maximum; Polish users have to know the English word *square* (most do). **LOW–MEDIUM.** Distinctiveness medium–high.
2. **Chipino**: *chip in* turned into an Italian-sounding diminutive: everyone chips in for dinner. Warm, with a food-and-friends feel. The best symbol fit of the round (two `i`s and a final `o`). All the old CHIPIN marks are dead. Doubts: `chipino.com` belongs to an Arduino hobby-board project, so the `.com` would have to be bought or replaced; the search noise includes chip shops and poker chips. **LOW–MEDIUM.** Distinctiveness medium.
3. **Owebye**: *owe* + *bye*, "goodbye to owing", which is the moment the app exists for. Six letters, `.app` and `.com` both free, and the leading `O` can be the whole symbol. Doubts: the owe- space has several small finance apps (Oweview, Owy, Owee); Polish readers will split it unpredictably ("o-we-baj"); it mentions owing, which sits close to the brief's "without moralising about who owes". **MEDIUM.** Distinctiveness high.

Runner-up: **Evenquid** (clean everywhere, but British-only currency slang).

## Surprises

- **Fairdos**, an expense-splitting app with the same guest-without-account pitch, went live on the App Store on 2026-11-11. With **Fair: Split Bills With Friends**, the `fair-` root is now occupied in the category.
- Eleven `even-` compounds had a free `.app` but a `.com` registered **in 2026**, two of them on 2026-11-26. Expect `even-` names to vanish fast.
- **HALFSIES** is a registered US class 9 mark for budgeting software (Cozy Seal Software), so even the playground form has been claimed once.

## Next steps if one is picked

- Register `<name>.app`, `get<name>.app` and the free `.com` now (Squarsies and Owebye have both).
- Deep screen in the style of `deep-screen-rimbli.md`: TMview/EUIPO and UPRP in classes 9/36/42; for Squarsies, the full HALFSIES record (TSDR 98955786) and any EU `-SIES` marks for finance software; for Chipino, contact status of the Howtronics project and EU CHIPIN marks; for Owebye, OWE/OWEE/OWY marks in class 9/36.
- Reading test with Polish and English speakers (Squarsies stress; Owebye "OH-bye" against "o-we-baj").
- Render the wordmark with the symbol (Squarsies: i-dot; Chipino: i-dot or final `o`; Owebye: leading `O`) before deciding.
