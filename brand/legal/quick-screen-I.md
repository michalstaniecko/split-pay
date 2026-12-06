# Quick screen I: Nordic/Norwegian-sounding names

Fast filter, not clearance. Date checked for every item: **2026-12-05**. Goal: one more alternative to compare against Rimbli. This round tries names with a Norwegian flavour that English and Polish speakers can still say. Names from `name-longlist*.md`, `quick-screen-A…G.md` and their "rejected on sight" lists are not repeated. Those lists already include Felles, Varde, Dugnad, Greit, Felag, Takk, Krets, Folka, Gilde, Lagom, Kalas, Ferdig, Fint, Hytte, Venn, Delt, Flokk, Ting, Dela, Spleis, Ihop, Sammen, Fika, Likt, Hygge, Kompis, Glad and Gjeng.

## Method

1. **Brainstorm:** 96 names in total. They are real Norwegian, Danish or Swedish words with a positive meaning (friendly, lovely, hi, together, share), Norwegian-looking coinages (`del-` "share", `venn-` "friend", `-vik` "bay", `-by` "town", `-sen`), and Norwegian spellings of English words (*ålreit*). Filters: 7 letters or fewer, no å/ø/æ, kept out of the quit/kvitt/even sound field, and no *spl-*, *Vipps*, *Splid* or *Rimbli* look-alikes.
2. **`.app` first:** Google Registry RDAP (`pubapi.registry.google/rdap/domain/<name>.app`, 404 = unregistered). The endpoint rate-limits with HTTP 429, and those names were re-queried with a pause. Names with `.app` taken were cut without further checks. "Free" means unregistered. Premium pricing was not checked.
3. **`.com`:** `whois -h whois.verisign-grs.com`, then an HTTP fetch to see whether the domain is in use. For the top names, `get<name>.app` was also checked.
4. **App Store:** iTunes Search API, `entity=software`, `limit=25`, in the `us`, `pl` and `no` storefronts. Titles containing the name, or its first five letters, were recorded. One-letter neighbours (Hejsan, Heisa, Heia, Venli, Vennly, Deili, Glimr, Delvig, Alright) were also searched in the US storefront.
5. **Web, Google Play and trademarks:** web searches for "<name> app", the name with company/software/brand, and the name with trademark mirrors (Justia, Markinton, Trademark Elite). Google Play was covered only through indexed search results. TMview, EUIPO, UPRP, WIPO and the Norwegian Patentstyret were **not** checked, so a miss here does not mean a name is clear.
6. **Meaning:** Norwegian meanings were checked in the Bokmål and Nynorsk dictionaries through the ordbokene.no API (`ord.uib.no`). EN, PL, DE, SV and DA were checked from knowledge. Polish was checked for inflected forms of common nouns and first names (the Rondli/Lindy lesson) and for the Polish reading of each spelling.

Risk: **LOW** = no same-field or same-name software found and `.app` free. **MEDIUM** = a namesake or one-letter neighbour in adjacent software, or a meaning or pronunciation caveat. **HIGH** = a same-name or near-identical app in social, travel or finance, or a bad meaning.

## Cut on the `.app` domain (registered)

Samle, Fordel, Trivel, Laget, Bidra, Rolig, Ordna, Samla, Frende, Glede, Ferie, Fiks, Turli, Nisse, Lune, Venna, Ekte, Tilli, Venni, Glimt, Dele, Delio, Morro, Samli, Vika, Koselig, Kosi, Halla, Vinur, Trivsel, Trivio, Rolli, Heisi, Hilsen, Okei, Nais, Lykke, Folkli, Heia, Stas, Hygli, Vennly, Hilsa, Felag (44 names). As in earlier rounds, almost every real Nordic word of 4–6 letters is registered. Only longer words (*vennlig*, *deilig*) and the *hei sann* spelling were free.

## Cut on sight (`.app` free, not screened further)

| Name | Idea | Reason for the cut |
|---|---|---|
| Snill / Snilli / Snilla | NO *snill* = kind | EN cannot read `snill` naturally. Snilli suggests "silly", and Snilla suggests "snivel" |
| Trivli | NO *trivelig* = pleasant | EN hears "trivial" / "trivially" |
| Kosli / Koslig | NO *kos* = cosiness | EN hears "costly", a poor fit for a money app |
| Lagli / Lagvik / Lagsam / Lagsi | NO *lag* = team | EN *lag* = delay. Lagli also reads "laggy" |
| Vennvik / Vennsen / Vennle / Vennlo / Vennis / Venvik | NO *venn* = friend | Clumsy, and they share Venmo's *Ven-*. Vennis reads like "Venice" |
| Heisa | NO *heise* = hoist. *Heisa!* = heave-ho | Weaker than Heisan. *Heis* = elevator |
| Ordni | SV *ordna* = sort out | Reads "ordinary". The base word *ordna* `.app` is taken |
| Delby / Vennby / Delund / Delsen / Fellund / Fellik / Felli / Delvi | Coinages from *del-* "share", *venn-*, *fell-*, plus place-name endings | Bland or surname-like. Felli/Fellund repeat the round-2 *fell-* family. NO *delvis* = "partly", a weak meaning |
| Samvik / Sambu | *sam-* = together | PL *sam* = alone. Sambu is too close to EN *sambo*, a racial slur |
| Tursen | NO *tur* = trip, plus *-sen* | Reads as a surname, and has no i |
| Lettli / Lettvint | NO *lett* = light, easy | Awkward `-tli` cluster (dropped in round 3 too). *Lettvint* also means "superficial", and it has 8 letters |
| Bytti | NO *bytte* = exchange | Exchange is a cliché. EN hears "bitty" |
| Tusli | NO *tusle* = potter about | EN hears "tussle", a fight |
| Godli | — | EN hears "godly" |
| Takkli | NO *takk* = thanks | EN hears "tackly" / "tacky" |
| Hilse | NO *hilse* = to greet | EN "HILLS-ee". Hilsen (the better word) has `.app` taken |
| Vennlig | NO *vennlig* = friendly | Kept as the 7-letter sibling of Vennli and screened with it |

## Screened names (`.app` free)

| Name | Meaning / feel | EN / PL reading | .app | .com | App Store / web / trademarks | Risk |
|---|---|---|---|---|---|---|
| **Heisan** | From NO *hei sann* (dictionary interjection for cheer or surprise, spoken as "hi there!"). SV *hejsan* = "hi!" | HAY-san (EN may also say HIGH-san) / HEJ-san, same as NO | **free**; `getheisan.app` free | taken (2001): **Heisan Markus Mühleisen**, a German trade business in Großbottwar, site "under revision" | No app named Heisan or Heisann (US/PL/NO). Nearest: HeiaHeia, a Finnish fitness app, and the Heis fashion app. No HEISAN mark in the mirrors (nearest: HELISAN, class 28) | **LOW–MEDIUM**: clean in software, but `.com` is held, and in German *HeiSan* is a common short form for *Heizung-Sanitär* (heating and plumbing) |
| Heisann | Same word, NO spelling | same | **free** | taken (2025-10, no content) | No hits | Variant of Heisan. The double `nn` looks more Norwegian but is harder to type |
| **Alreit** | From NO slang *ålreit* = "all right" (English borrowed back with Norwegian spelling) | al-RITE / AL-rejt | **free**; `getalreit.app` free | taken (2020), parked at `/lander` (probably for sale) | No Alreit app or brand found. "Alright" apps are many (Alright CRM, alright check-ins), but none in finance. Nearest mark: ARREITOUCH (property management) | **MEDIUM**: it reads as "alright", a common word that is weak as a mark. Search results drown in *alright* |
| **Delvik** | Coinage that looks like a Norwegian place name: *del* (NO "share") + *vik* (bay) | DEL-vik / DEL-vik | **free**; `getdelvik.app` free | taken (2019), unconfigured Russian hosting page | No app, company or place found (Foldvik is the nearest place name). Russian surname *Delvig* (poet) is a distant echo | **LOW**: the cleanest result, but the meaning is weak and the name sounds like a place rather than a friend |
| Deilig | NO/DA (*dejlig*) = lovely, delightful, delicious ("så deilig at du kunne komme!"). Contains *del* | DAY-lig / DEE-lig / DELL-ig in EN (unstable) / DEJ-lig | **free**; `getdeilig.app` free | taken (2018), blank page | No app. DEJLIG, US class 8 hand tools ([Markinton](https://markinton.com/trademark/dejlig-88442471)). Deili apps (Shopping, Fitness) are one letter off | **MEDIUM**: unstable EN reading. NO also uses *deilig* for a "hot", attractive person, and the food sense dominates |
| Glimri | Coinage from NO *glimrende* = brilliant, excellent | GLIM-ree / GLIM-ri | **free**; `getglimri.app` free | taken (2007), no response | No Glimri app. Glimr is crowded (mental-wellness, dating and music apps), and Glimra is a Swedish utility | **MEDIUM**: one-letter neighbours in social and wellness apps, and it reads as an "-i" form of Glimr |
| Folkvik | Coinage: *folk* (people) + *vik* (bay). Echoes Folkvang (Norse myth) | FOHK-vik (silent l in EN) / FOLK-vik | **free** | **free** (the only `.com` free in the round) | No hits in stores, web or mirrors | **LOW–MEDIUM**: free on both domains, but 7 letters, heavy, and a split EN/PL reading of `folk` |
| Lefse | The Norwegian soft potato flatbread shared at gatherings (the "extreme" option) | LEF-suh / LEF-se | **free** (Lefsa also free) | taken (1997) | No apps (US/PL/NO). A food word in Norwegian-American culture | **MEDIUM**: no i, no link to money or friends. The food meaning dominates search |
| Vennli | From NO *vennlig* = friendly (*venn* = friend) | VEN-lee / VEN-li | **free** (Vennlig free) | taken (2014; Vennlig 2019) | **Venli** (Venli ApS, DK): an AI travel planner app, one letter off, in an adjacent field. Venli Workspace. Venmo shares *Ven-* | **HIGH**: Venli travel app plus Venmo proximity |
| Venlig | DA *venlig* = friendly | VEN-lig / VEN-lig | **free** | taken (2017) | **Venlig** (Social Networking, Jesper Mosegaard, DK, 2025–2026): same name | **HIGH**: identical social app |
| Turvenn | NO "hiking / trip buddy" | TUR-ven / TUR-ven | **free** | taken (2024) | **Turvenn** (Social Networking, Social Garden AS, NO, since 2015): same name | **HIGH**: identical Norwegian social app |
| Hyggli | From DA *hyggelig* = nice, friendly | HIG-lee or HUG-lee / HYG-li | **free** | taken (2015) | **Hygglo** (SE, rentals marketplace, Lifestyle) one letter off; *hygge* is overused | **HIGH**: Hygglo plus the hygge cliché |

Polish inflection check for the screened names: none is a case form of a common Polish noun or first name. Heisan, Alreit, Delvik, Deilig, Glimri, Folkvik and Lefse have no Polish meaning. None has an unintended meaning in EN, DE, NO, SV or DA beyond the notes above (Heisan = *HeiSan* trade short form in DE, Deilig = "hot" in NO slang).

## Top 3

1. **Heisan**: a Norwegian "hi there!" that Swedes also read as their *hejsan*. The name greets the user the way a friend does when the group meets (*friendly, not childish*). It says nothing about money (*clear, not cold*; *fair, not preachy*), and it is light and short (*light, not flimsy*). Two syllables, six letters, one i in the middle for the tilted-block i-dot. Poles read it the way Norwegians say it. Doubts: `.com` belongs to a German trade business, German readers may see *HeiSan* (heating/plumbing), and some English readers may say HIGH-san. **LOW–MEDIUM.**
2. **Alreit**: the Norwegian way of writing "all right". English readers get the meaning at once and Norwegians recognise the spelling. "It's all right, we're done" fits the settle-up ending without the crowded quits/even sound (*fair, not preachy*; *confident, not loud*). One i. Doubts: close to the common word *alright*, so weaker as a mark and in search. The same "all good" idea as round 2's Greit. `.com` is parked. **MEDIUM.**
3. **Delvik**: an invented Norwegian place, "share bay" (*del* = share). It is the most ownable name here, with no store, web or trademark hits, and both readings agree. The best option if the owner wants a quiet name. Doubts: weak emotional content (it reads like a village, not a friend), and `.com` is registered but unused. **LOW.**

Runner-up: **Folkvik** (the only name with both `.app` and `.com` free, but heavy and 7 letters). **Deilig** has the warmest meaning ("lovely") but an unstable English reading.

## Next steps if one is picked

- Register `<name>.app` (and `get<name>.app`) now. Recent rounds showed new namesakes appearing within weeks.
- Run a deep screen in the style of `deep-screen-rimbli.md`: query the USPTO backend directly, run TMview/EUIPO, **Patentstyret (NO)** and UPRP searches in classes 9/36/42, and check one-letter neighbours (Heisan: Heisa, Hejsan, Heia, Heisann; Alreit: Alright, Alrite; Delvik: Delvig, Dellvik, Delvi).
- Run a reading test with Polish and English speakers (HAY-san vs HIGH-san; whether Alreit reads as "alright").
