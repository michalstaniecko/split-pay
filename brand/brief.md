# Kwitz logo brief

Steps 1–2 of the logo-design process: the brief and the category audit. Later steps (gallery, construction, proof loop, export) work from this file alone. Sources: `docs/SPEC.md`, `GLOSSARY.md`, ADR-0022 (name), ADR-0024 (website), `packages/ui/src/themes.ts`, `apps/mobile/app.json`, `apps/website/src/i18n/strings.ts`.

## Product

- **What it is:** a free, ad-free mobile app (iOS and Android, built with Expo) for splitting shared expenses between friends, plus a view-only web group preview and a static landing/legal website at `kwitz.app`.
- **Who uses it:** groups of friends, flatmates and travellers. Scale is "friends", not businesses. Not everyone installs the app: some people are members without an account and follow a group from a shared link.
- **Scope:** from a single **quick bill** ("pizza on Friday") to a multi-day **trip** where members are present on different days, to an open-ended **group** such as a shared flat. Multiple currencies, receipt photos, incomes, settlements.
- **The one job:** work out who pays back whom, with the fewest transfers, until everyone is even ("kwita"). The website pitch: "Split expenses with friends, from one dinner to a two-week trip." PL: "Kwitz wylicza najmniej przelewów, po których wszyscy są kwita."
- **Character:** two UI themes, **Fresh** (youthful: vivid colours, large radii, emoji, micro-animations) and **Classic** (subdued), each light and dark. The logo must sit comfortably in both.
- **Markets:** global from the start; MVP languages PL and EN (UI is Polish-first), more languages (up to 15+, RTL later) planned.

## Name

- **Exact text:** `Kwitz` — capital K, lowercase `witz`, one word, no diacritics. Domain `kwitz.app`; bundle ID `app.kwitz`; scheme `kwitz://` (ADR-0022). Verified in `apps/mobile/app.json` (`"name": "Kwitz"`), `docs/SPEC.md`, website copy.
- `split-pay` is only the repo / internal working name (packages `@split-pay/*`, storage keys). It never appears to users and must not appear in the logo.
- **Meaning (ADR-0022):** a coined spelling of English "quits" ("we're quits" = nobody owes anyone anything), which is exactly where a settle-up ends. Useful resonances:
  - PL **"kwita"** = "we're even / we're square" (the website PL copy already says "wszyscy są kwita").
  - PL **"kwit"** = a receipt, slip or stub (e.g. "kwit bagażowy", "kwit depozytowy"); **"kwitować"** = to acknowledge receipt, to sign off a debt.
  - DE **"quitt"** = even, square. DE **"Witz"** = joke (harmless, slightly playful).
- **Pronunciation:** "kwits", rhymes with "quits"/"fits". One syllable.
- **Culture notes for later steps (Memory/Culture tests):** English "quits" also means "giving up"; the mark should read as *even/settled*, never as *quitting* or exit. "Kwitz" looks close to "quiz"; avoid question-mark or game-show cues. The K-w-z letters have no known offensive reading in PL or EN. Treat "kwit" = receipt as a meaning to *know*, not to draw (receipts are a category cliché, see below).
- **Letter shapes worth noting:** the strong diagonals of K, w and z; the `tz` ending; the dot of the i (a single free element). The name is short (5 letters), so a full wordmark stays legible.

## Personality

1. **Friendly, not childish** — friends splitting a pizza, but money is involved and must be trusted.
2. **Clear, not cold** — it computes exact amounts (minor units, deterministic rounding), yet it is not a bank.
3. **Light, not flimsy** — quick and fun to use (Fresh theme, emoji), but holds up in the subdued Classic theme and on a store listing.
4. **Fair, not preachy** — the payoff is "we're even": balance and closure, without moralising about who owes.
5. **Confident, not loud** — a committed, distinctive mark in a crowded "split" category, without fintech flash.

## Constraints

### Existing brand colours (from `packages/ui/src/themes.ts`)

| Token | Fresh light | Fresh dark | Classic light | Classic dark |
|---|---|---|---|---|
| primary | `#7C3AED` (violet) | `#A78BFA` | `#1F3A5F` (navy) | `#8FB3DE` |
| accent | `#C6F432` (lime) | `#C6F432` | `#B08D57` (brass) | `#C9A86A` |
| text | `#1A1033` | `#F4F0FF` | `#1C2430` | `#E8EAED` |
| background | `#FAF8FF` | `#110A22` | `#F7F7F5` | `#121417` |
| positive | `#12B76A` | `#32D583` | `#2E7D4F` | `#6FBF8E` |
| negative | `#F04438` | `#F97066` | `#B3261E` | `#E5786F` |

- The only committed brand pairing is **Fresh violet `#7C3AED` + lime `#C6F432`** (Fresh is the default "youthful" family). Classic navy `#1F3A5F` + brass `#B08D57` is the subdued alternative. Violet/lime already differs from the category's blue/green; keep that, but avoid a purple-to-blue gradient (AI cliché, see below).
- **Not brand colours:** `#208AEF` (splash background) and `#E6F4FE` (Android adaptive-icon background) in `app.json` are Expo template defaults. The current `icon.png`, adaptive-icon layers, splash icon and both `favicon.png` files (mobile and website) are the **Expo template placeholder** (white chevron on blue grid). No logo exists yet; nothing has equity to preserve.
- **Open, assumed:** the logo may introduce its own palette of 1–3 flat colours; tokens may later be adjusted to match the logo, not the other way round.

### Type

- No brand typeface exists. The website uses the system font stack (`system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`); the app uses system fonts (`expo-font` installed, no custom face). Fresh uses weight 800, Classic 600.
- **Open, assumed:** the wordmark is custom-lettered or based on an SIL OFL typeface, outlined in the master; no licence-restricted fonts.

### Platforms and required variants

| Platform | Needs |
|---|---|
| iOS (App Store) | 1024 px app icon; layered icon for Liquid Glass with light, dark, clear and tinted modes (`ios.icon` points at `assets/expo.icon`) |
| Android (Google Play) | adaptive icon: foreground, background, **monochrome** layer (themed icons); 512 px Play Store icon |
| Splash screen | standalone symbol on a flat brand-colour background (`expo-splash-screen`, image width 76) |
| Web (Expo group preview, `kwitz.app/g/*`) | favicon (`/favicon.ico` and PNG), legible at 16 px |
| Website (Astro, `kwitz.app`, EN at `/`, PL at `/pl/`) | header lockup (symbol + wordmark), favicon, 1200×630 Open Graph image (`public/og.png`), works on light and dark |
| Store listings / social | square avatar, feature graphic (open, assumed needed) |
| Print | open, assumed not needed beyond a one-colour version |

- **Variants:** symbol alone (becomes the app icon), wordmark alone, horizontal lockup; full colour, one-colour black, one-colour white (reversed); light and dark backgrounds.
- **Hard rules:** legible at 16 px; symbol works without the wordmark; no text inside the icon besides a possible single letter; RTL-neutral (the mark should not imply a reading direction that flips badly in future RTL locales — open, assumed acceptable if it does not mirror).

## Decision-maker

- **Who decides:** the repo owner, Michał (product owner and sole developer). Open, assumed: no other stakeholders.
- **"Done" means (open, assumed):** a signed-off master mark (symbol + wordmark + lockup) and an exported set replacing every placeholder: iOS icon (incl. dark/tinted), Android adaptive + monochrome layers, splash icon, favicons for the app web export and the website, and the website OG image.
- **Open, assumed:** budget for a human designer pass and a trademark check (EUIPO, USPTO — already flagged as required before launch in ADR-0022) comes after sign-off.

## Category audit

Descriptions from memory as of late 2026; marks change, so verify against the stores before the line-up test in step 5. Competitor logos were not rendered.

| # | Product | Relation | Mark (shape, colour, type) |
|---|---|---|---|
| 1 | **Splitwise** | direct, category leader | Folded-paper / faceted diamond "S" shape, angled planes; mint-teal green (~`#1CC29F`) with grey/dark facets; lowercase rounded sans wordmark |
| 2 | **Tricount** (bunq) | direct, strong in EU | Geometric triangle-based symbol (the "tri"); blue/teal tones, lately aligned to bunq's colourful palette; lowercase sans wordmark |
| 3 | **Settle Up** | direct | Rounded app icon with arrows / balance motif suggesting exchange; green-teal and blue; plain sans wordmark |
| 4 | **Splid** | direct | Simple bold glyph on a warm coloured (orange/red-ish) rounded square; lowercase geometric sans |
| 5 | **Spliit** | direct, open-source | Small geometric mark with the doubled "ii" as the idea; blue/teal-ish; lowercase sans wordmark |
| 6 | **Kittysplit** | direct, web | Playful cat / money-kitty illustration; warm orange-pink; friendly rounded type |
| 7 | **Splitser** (ex WieBetaaltWat) | direct, NL | Split/pie motif, green-blue palette; rounded sans |
| 8 | **Venmo** | payments neighbour | Italic bold "V" / "venmo" wordmark; Venmo blue (~`#008CFF`) on white |
| 9 | **Revolut** | banking neighbour | Monochrome "R" lettermark and "Revolut" wordmark in tight geometric sans; black/white, colourful gradient cards in product |
| 10 | **Cash App** | payments neighbour | White "$" with stroke on bright green (~`#00D632`) rounded square |
| 11 | **PayPal** | payments neighbour | Overlapping double "P" in two blues; since 2024 a black/white wordmark (Pentagram) |
| 12 | **BLIK** (PL) | PL payments neighbour | Bold "blik" wordmark, black with a red/colour accent dot; the PL user's everyday transfer method |

### Patterns

- **Shapes:** letters split in two or folded (S, V, P, $), triangles/pie slices for "splitting", arrows going both ways for "exchange", rounded squares with one white glyph.
- **Colour:** an overwhelming **mint/teal money-green** (Splitwise, Cash App, Settle Up, Splitser) and **fintech blue** (Venmo, PayPal, Tricount, Spliit). Orange appears only among small players (Splid, Kittysplit). Violet and lime are essentially unused by the split apps.
- **Type:** lowercase, rounded or neutral geometric sans; little letterform customisation.

## Cliché list

What the gallery steers away from. **Dominant category colours: mint/teal money-green (`~#1CC29F`, `~#00D632`) and fintech blue (`~#008CFF`).**

Category clichés:
1. **Money-green and fintech blue** as the main colour (see above).
2. **Currency symbols** — $, €, zł, %, or a coin with a symbol.
3. **Coins, wallets, piggy banks, banknotes, credit cards.**
4. **Receipts** — zig-zag-edged paper, torn bill, itemised slip (tempting because "kwit" = receipt; avoid the literal drawing).
5. **A shape cut in half / a pie or pizza slice / a split circle** — the default "split" metaphor every competitor uses.
6. **Two opposing arrows / circular exchange arrows** — the generic "transfer" icon.
7. **Scales of justice / balance beam** for "even" — literal and heavy.
8. **Handshake, high-five, clinking glasses, group of people silhouettes** — literal "friends".
9. **Equals sign "=" or a zero "0" as the whole idea** — the obvious reading of "even/quits"; usable only as a starting point that gets an ownable twist.
10. **Checkmark / tick** for "settled" — overlaps with every to-do and payment-confirmation icon.
11. **A plain white lowercase letter on a coloured rounded square** with no letterform detail ("k" in a squircle).
12. **Calculator, abacus, chart bars.**

AI-brand clichés (from `references/trends.md`):
13. **Gradient orbs** and glowing blobs.
14. **Sparkles / four-point stars** as decoration.
15. **Radial marks with a central hole** (sunburst, aperture, flower-like loops).
16. **Purple-to-blue gradients** — a specific risk here, because Fresh primary is violet `#7C3AED`; use violet flat, paired with lime, never fading into blue.
17. **Baked-in glass, specular highlights, 3D bevels** — the OS renders Liquid Glass itself; the master stays flat.
18. **"Soft-minimal" blanding** — pastels plus a neutral geometric sans, indistinguishable from the rest.
19. **Avatar-only, platform-first marks** that fail outside a social feed or at 16 px.
