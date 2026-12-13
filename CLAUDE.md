# split-pay

An app for splitting expenses between friends. pnpm monorepo (Turborepo), TypeScript across the whole stack.

- Product specification: `docs/SPEC.md`. Architecture decisions: `docs/adr/`. Domain vocabulary: `GLOSSARY.md` — use these terms in code and conversation.
- `apps/mobile` — Expo (iOS/Android/web), Expo Router, Unistyles. Details: `apps/mobile/AGENTS.md`.
- `apps/api` — Hono, exports a typed client from `@split-pay/api/client`.
- `apps/website` — static Astro site: landing and legal pages, EN at the root and PL under `/pl/` (ADR-0024). Copy in `src/i18n/strings.ts`, legal text in `src/content/legal/`.
- `packages/shared` — split and settlement logic (pure functions). Every change here requires tests.
- `packages/ui` — design tokens and themes (Fresh/Classic × light/dark).
- Operations (Coolify, DNS, ZeptoMail, backups): `docs/runbook.md`. Coolify resource names (`api-prod-split-pay`, `app-prod-split-pay`, `www-prod-split-pay`, `split-pay-postgres`) are under *Coolify → Project layout*.

## Rules

- Replies to the human in the main thread: terse. Lead with the answer, keep only what they need to act; clipped, telegraphic sentences are fine.
- Amounts are integers in the currency's minor units — never floats (ADR-0003).
- RTL-safe styles: `start`/`end`, not `left`/`right`.
- Code, names and documentation in English.
- Before finishing a task: `pnpm typecheck && pnpm test`.
- Releases: when asked for a production build or a test release (TestFlight, Play internal), run `pnpm release:ios` / `pnpm release:android` from the repo root (try `--dry-run` first); never improvise the manual steps. See *Building and releases* in `apps/mobile/AGENTS.md`.
- Production deploys: `pnpm deploy:prod` from the repo root (`--dry-run` first); never call the Coolify API or read its token by hand. See *Deploys* in `docs/runbook.md`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (`michalstaniecko/split-pay`, via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
