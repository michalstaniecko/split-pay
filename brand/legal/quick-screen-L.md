# Quick screen L: acronyms of phrases that describe the app

Fast filter, not clearance. Date checked for every item: **2026-12-05**. Goal: names that are **acronyms of natural English phrases about the app** ("split the bill", "who owes what", "we're all square", "pay it back") and that read as a word (NASA, SCUBA), 4–6 letters. Bare initialisms are listed only if the idea is exceptional. A parallel round M covers compound and portmanteau names.

**Name filters:** pronounceable in EN and PL; no bad meaning in EN, PL (including case forms), DE or NO; away from Splitwise, Tricount, Settle Up, Splid, Quitt/Quitts/Kwitsy/KWIT, SumUp, Float, Tabby and Rimbli; the quit/quits/even field is avoided as a *name* (it may appear inside an expansion). A middle `i` or `o` is a bonus (the symbol can replace the i-dot or the whole `o`, `provenance.md`). Names already in `name-longlist*.md` and `quick-screen-A…K.md` are not repeated (Pion, round 1, was dropped for that reason).

## Method

1. **Brainstorm:** 120 phrase→acronym pairs. Early pairs aimed at real words (DEFT, FEST, SORT); once every 4-letter word proved registered, later pairs aimed at 5-letter pseudo-words, mostly with the tail "…, Owe Nothing" (`-ON`) or "…, Owe No One" (`-ONO`).
2. **`.app` first:** Google Registry RDAP (`pubapi.registry.google/rdap/domain/<name>.app`, 404 = unregistered). HTTP 429 answers were re-queried after a pause. "Free" means unregistered; premium pricing was not checked.
3. **`.com`:** `whois -h whois.verisign-grs.com`, then an HTTP fetch of the survivors' `.com` to see whether it is in use or for sale.
4. **USPTO:** queried directly through the public search backend `tmsearch.uspto.gov/prod-stage-v1-0-0/tmsearch` (JSON, `wordmark:` queries with `?`/`*` wildcards; live marks read, classes 9/36/42 counted). Word marks only, no design codes.
5. **App Store:** iTunes Search API, `entity=software`, `limit=25`, storefronts `us`, `pl`, `gb`. **Google Play:** search page `play.google.com/store/search?q=…&c=apps` (US, `hl=en`), package IDs read. **Web:** web searches for the top names. TMview, EUIPO, UPRP, WIPO were **not** checked.
6. **Meaning:** EN, PL (nominative plus genitive/plural of common nouns and first names, the Rondli/Lindy lesson), DE, NO from knowledge; common foreign acronym readings were searched.
7. **Forcedness:** how natural the expansion is as a phrase a person would say. **Natural** = an idiom or something people say ("pay it back", "let's all square up"). **Okay** = a plausible slogan. **Forced** = words bent to fit the letters.

Risk: **LOW** = no same-name or one-letter software/finance mark or app found and `.app` free. **MEDIUM** = a namesake in adjacent software/finance, a known acronym that dilutes search, or a meaning caveat. **HIGH** = same-name or near-identical live mark in class 9/36/42, or a bad meaning.

## Domain findings in numbers

- **`.com`: 120 of 120 registered.** Every acronym tried, 3 to 6 letters, real word or not, has a registered `.com`. The acronym route cannot produce an owned `.com`.
- **`.app`: 95 of 120 registered.** Every real English word tried (DEFT, FEST, FEAST, SORT, TIDY, SOFA, SAFE, SAME, SEAM, KISS, KEEP, SOBER, SOLAR, TOAST, SAGA, LEVEL…) is registered. `some.app` answers RDAP 404 but is almost certainly a registry-reserved premium word.
- **4-letter acronyms:** the only free `.app` were initialisms or pseudo-words nobody can say as a word (PBIF, BIOP, LCIE, FTIO, SIOG, PBON, PEOB, BNSL, SNSL, TIOF) plus two pronounceable ones, LASU and SEBE. The brief's warning holds: **every pronounceable 4-letter word-acronym was taken**.
- **Trademarks (USPTO, checked, not assumed):** the word-like 4-letter acronyms are crowded in the software and finance classes. Live marks in classes 9/36/42: DEFT 5, SION 7, NONA 12, SEAM 11, SOFA 4, FEST 6, FEAST 7, GEST 3, TOGA 3, and **PAYO 6, held by Payoneer, BMO, AmTrust and others**. Exceptions with no live mark in 9/36/42: SPIF, WOWI (its `.app` is registered). The 5-letter pseudo-words were mostly clean (below).

## Cut on the `.app` domain (registered)

Format: ACRONYM = expansion.

DEFT = Divide Expenses Fairly Together; SPIF = Splits Paid In Full; SION = Settle It, Owe Nothing; DION = Divide It, Owe Nothing; NOAH = Nobody Owes Anyone Here; WOWI = Who Owes Whom, Instantly; TOGA = Tally Our Group Accounts; GEMS = Group Expenses Made Simple; SOCK = Split Our Costs Kindly; BEST = Bills Evenly Split Together; FAST = Fair And Square Together; TEAM = Track Expenses Among Mates; EPIC = Every Penny Is Counted; SEAM = Split Evenly Among Mates; SPOT = Split Payments Owed Together; SIFO = Split It Fairly, Okay?; NOOA = No One Owes Anything; NWAS = Now We're All Square; ASIS = All Square In Seconds; OWEN = Owe? We're Even Now; ESFA = Even Shares For All; SOFA = Shared Outings, Fair Amounts; SAFE = Split All Fees Evenly; SAME = Split All Meals Evenly; SOLI = Settle Our Little IOUs; DIBS = Divide Into Bill Shares; LACI = Let's All Chip In; WACI = We All Chip In; KISS = Keep It Simple, Split Smart; KEEP = Keep Everyone Even, Please; SOBER = Split Our Bills Evenly, Responsibly; SOBI = Split Our Bills Instantly; DOBE = Divide Our Bills Evenly; SORT = Settle Our Running Tab; KORT = Keep Our Running Tab; SORTE = Settle Our Running Tabs Easily; SIOT = Settle In One Tap; TIOP = Tabs In One Place; LEIO = Let's Even It Out; GEST = Group Expenses Split Together; FEST = Friends' Expenses Split Together; TIDY = Tab Is Divided, You're even; TIDE = Tab Is Divided Evenly; SOLO = Settle Our Little Owings; TION = Tally It, Owe Nothing; SISI = Split It, Settle It; WOW = Who Owes Whom; IOU = I Owe You; STB = Split The Bill; FAS = Fair And Square; DIFO = Divide It Fairly, Okay?; KEE = Keep Everyone Even; SETT = Split Expenses, Track Together; MEES = Mates' Expenses, Evenly Split; SPON = Split, Pay, Owe Nothing; SCON = Share Costs, Owe Nothing; DEON = Divide Evenly, Owe Nothing; DEBON = Divide Every Bill, Owe Nothing; NONA = No Owing, No Awkwardness; NINA = No IOUs, No Awkwardness; ASAL = All Square At Last; ASON = All Square, Owe Nothing; WOWO = Who Owes, Who's Owed; WOWE = Who Owes Whom, Easily; WOWS = Who Owes What, Sorted; SAGA = Settle All Group Accounts; SUGA = Square Up Group Accounts; TUGA = Tally Up Group Accounts; SEDI = Settle Every Debt Instantly; SEBI = Split Every Bill Instantly; SOTI = Settle Our Tabs Instantly; FEAST = Friends' Expenses, All Settled Together; TOAST = Tally Of All Shared Tabs; SOLAR = Split Our Lunch And Rides; SEON = Split Evenly, Owe Nothing; ESON = Even Split, Owe Nothing; CION = Chip In, Owe Nothing; SIONO = Split It, Owe No One; WONO = Who Owes? No One; PAYO = Pay As You Owe; PBAS = Pay Back, All Square; SUAS = Settle Up, All Square; CIAS = Chip In, All Square; SIES = Split It, Even Steven; PUES = Pay Up, Even Steven; CISU = Chip In, Square Up; AIOD = All IOUs Done; SUON = Settle Up, Owe Nothing; SETON = Split Every Tab, Owe Nothing; SELON = Split Every Lunch, Owe Nothing; LEBON = Log Every Bill, Owe Nothing; HION = Halve It, Owe Nothing; SBON = Split Bills, Owe Nothing; AIO = All In Order; FON = Friends Owe Nothing (95 pairs). SOME = Split Our Meals Evenly answered 404 but is treated as reserved, as noted above.

Several of these would have been cut anyway: SEBI (Securities and Exchange Board of India), TOAST (Toast Inc., restaurant payments), SEON (SEON fraud-prevention fintech), PAYO (Payoneer), SOBER/KISS/SISI (meaning), SOLI (PL *soli* = genitive of *sól*, salt).

## Cut on sight (`.app` free, not screened further)

| Acronym | Expansion | Forced? | Reason for the cut |
|---|---|---|---|
| SABON | Split All Bills, Owe Nothing | okay | SABON live in class 9 (Heidelberger Druckmaschinen, the Sabon typeface) and classes 3/35 (Sabon cosmetics, IL) |
| CISON | Chip In, Split, Owe Nothing | okay | One letter from **CISION** (Cision AB, PR software, live in 9/35/42) |
| SOBON | Split Our Bills, Owe Nothing | okay | EN reads "sob on" |
| SEBE | Split Each Bill Evenly | okay | No sound shape in EN (SEE-bee / SEB-ee); Czech/Slovak *sebe* = oneself |
| FSION | Friends Split It, Owe Nothing | forced | Unpronounceable onset; reads as "fission" misspelt |
| SIOG | Settle In One Go | natural | Not sayable as a word (see-OG?); an initialism in practice |
| PBON / PEOB / FTIO / TIOF / BIOP / LCIE / SNSL | Pay Back, Owe Nothing / Pay Each Other Back / Friends' Tabs In Order / Tabs In Order, Friends / Bills In One Place / Let's Call It Even / Spend Now, Settle Later | mixed | Initialisms with no exceptional idea; BIOP reads "biopsy" |

## Screened survivors (`.app` free)

| Acronym | Expansion / forcedness | EN / PL reading | .app | .com | App Store / Play / web | USPTO (direct) | Meaning check | Risk | Brand strength |
|---|---|---|---|---|---|---|---|---|---|
| **PIBON** | **Pay It Back, Owe Nothing**. *Natural*: "pay it back" is an everyday phrase, and the second half says the outcome | PIB-on (or PEE-bon) / PI-bon | **free** | taken (2003), responds, no title | No PIBON app (US/PL/GB); Play: no exact match; web: none (PipOn, Pibbon unrelated) | `pibon` 0; `p?bon`: only a Mexican personal name (cl. 41); PIBO (CN, cl. 7); PIBONAN (food, cl. 35/43) | PL/DE/NO: none. `bon` = "good" (FR) helps. *PIB* = GDP in FR/ES/IT/PT, harmless. Faint EN "pee-" reading if stressed on the first vowel | **LOW** | Arbitrary-looking coinage, so registrable; the expansion is a tagline, not the name. Has both **i and o** (logo bonus) |
| **SEBON** | **Split Each Bill, Owe Nothing**. *Natural–okay*. Echoes FR *c'est bon* ("it's fine") | SEB-on / SE-bon | **free** | taken (1999), **parked "Sebon.com for sale"** | No SEBON app; but the iOS/Play search returns Nepali stock apps because **SEBON = Securities Board of Nepal** (`sebon.gov.np`), a finance regulator | `sebon` 0; **SEBONIC** live, class 36 (Cardinal Financial, mortgage platform); SEIBON (car parts, cl. 12) | PL/DE/NO: none. EN faint *sebum/sebaceous* echo | **MEDIUM** | Registrable coinage, but the regulator acronym and SEBONIC in finance dilute it; only an `o` (logo fits `b-o-n`) |
| **PEBON** | **Pay Each Bill, Owe Nothing**. *Okay*: users pay *shares*, not each bill | PEB-on (as in *pebble*) / PE-bon | **free** | taken (2008), responds, no title | No app, no web namesake | `pebon` 0, `pebbon` 0; PEBO (Swiss housewares cl. 21; a NY law firm cl. 45) | None found in EN/PL/DE/NO | **LOW** | Clean but sounds like a pebble brand; the weakest story of the three `-BON` names |
| TEBON | Track Every Bill, Owe Nothing. *Okay* | TEB-on / TE-bon | free | taken, 403 | iOS: **Tebon Securities** (德邦证券, Chinese broker, Finance) | TEBONIN (ginkgo drug, Schwabe, cl. 5) | DE: Tebonin is a known pharmacy brand | **HIGH** | Finance namesake decides it |
| SECON | Split Each Cost, Owe Nothing. *Okay* | SEK-on / SE-kon | free | taken | Drowns in "second", "Secom" | SECON POWER live **cl. 9**; IEEE SECON (cl. 41) | Reads as a misspelt "second" | **HIGH** | Weak: looks like a typo |
| SUONO | Square Up, Owe No One. *Forced* | SWOH-no / SU-o-no | free | taken | Suno (AI music) dominates; Italian music apps | **SUONO live cl. 9** (car audio, TX) | IT *suono* = "sound" | **HIGH** | A real Italian word owned in cl. 9 |
| SEONO | Split Evenly, Owe No One. *Forced* | see-OH-no / SE-o-no | free | taken | Play returns `com.seonai.seon` | `seono` 0, but **SEON** live cl. 42 (SEON Technologies, fraud prevention fintech) | — | **HIGH** | One letter from a fintech |
| LASU | **Let's All Square Up**. *Natural*, the best phrase in the round | LAH-soo / LA-su | free | taken | iOS: "LASU" (health), "MyLasu" (**Lagos State University**) | LASU live (cl. 3, 20), dozens of LASU* in goods classes, none in 9/36/42 | **PL *lasu* = genitive of *las*, "of the forest"** ("z lasu"), a case form of a very common noun | **MEDIUM–HIGH** | Weak: university acronym, Polish case form, 4 letters |
| ACION | All Chip In, Owe Nothing. *Okay* | AY-see-on / A-tsion | free | taken | Search returns "action" games only | `acion*` 10, none live | Reads as misspelt ES *acción* / EN *action* | **MEDIUM** | Weak: users will "correct" it to *action* |
| BNSL | **Buy Now, Split Later** (riff on BNPL). Initialism | bee-en-ess-ell | free | taken, no response | No app; nothing indexed | `bnsl*` 0, "buy now split later" 0 | — | **MEDIUM** | The one initialism with an idea, but BNPL means consumer credit (regulated in the EU/UK/US): wrong promise for a free, credit-free app. Unpronounceable |
| PBIF | Paid Back In Full. Natural phrase, initialism | pee-bee-eye-eff | free | taken (Palm Beach Image Factory) | Pension-fund apps (EPF, PF) | 0 hits | — | **LOW** | Very weak brand: unsayable, unmemorable |

Polish inflection check: LASU is a case form (genitive of *las*); SOLI (cut earlier) is the genitive of *sól*. PIBON, SEBON, PEBON, TEBON, ACION are not case forms of a common noun or first name. Nothing objectionable in DE or NO for the top three.

## Top 3

1. **PIBON**, "Pay It Back, Owe Nothing". The most natural expansion in the round and the cleanest record: no app, no web namesake, no USPTO mark or one-letter neighbour in 9/36/42, `.app` free. Five letters with a middle `i` *and* an `o`, so either logo treatment works (`P-i-b-o-n`). `bon` reads as "good" to anyone with a little French. Doubts: `.com` registered since 2003 (responds, content unknown); English speakers may say "PEE-bon". **LOW.**
2. **SEBON**, "Split Each Bill, Owe Nothing". A good phrase with a bonus pun, *c'est bon*, and `sebon.com` is openly for sale. Doubts: SEBON is the official abbreviation of the **Securities Board of Nepal**, and **SEBONIC** is a live US class 36 mark of a mortgage lender, both in finance. **MEDIUM.**
3. **PEBON**, "Pay Each Bill, Owe Nothing". As clean as PIBON (zero hits), but the phrase is less accurate and it has no `i`. Treat it as PIBON's fallback spelling rather than a separate idea. **LOW.**

Runner-up: **LASU**, "Let's All Square Up", the most natural phrase, sunk by Lagos State University and the Polish genitive "of the forest".

## Verdict on the acronym route

Weak. (1) **Domains:** every `.com` is registered and every real-word acronym's `.app` is too, so the only free names are 5-letter pseudo-words, which in practice are coinages with a backstory. (2) **Forcedness:** natural phrases ("split the bill", "who owes what", "we're all square") give unpronounceable initialisms (STB, WOW, WAS) or taken words. The pronounceable survivors all lean on one tail, "…, Owe Nothing", so the round collapses to one family (PIBON / SEBON / PEBON). (3) **Brand:** users will not know the expansion. It works as a tagline ("Pibon: pay it back, owe nothing"), not as meaning carried by the name. The name itself is then judged like any coinage, and on that test PIBON is only on par with round 3's coinages. If the owner likes the idea, PIBON is worth a deep screen. Otherwise the route adds nothing that Rimbli/Klossi/Tabwick lack.

## Next steps if one is picked

- Register `pibon.app` (and `getpibon.app`) now; check who owns `pibon.com` and whether it is for sale; price `sebon.com` (for sale) if SEBON stays in play.
- Deep screen in the style of `deep-screen-rimbli.md`: TMview/EUIPO/UPRP in 9/36/42 for PIBON and its neighbours (PIBO, PEBON, PIBBON, PYBON, PIBONE); App Store/Play on a real device in PL/GB/US/DE.
- Reading test with 5–10 EN and PL speakers: PIB-on vs PEE-bon; whether anyone hears "pee".
