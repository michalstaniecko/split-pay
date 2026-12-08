# Tabwick

> Repo and internal working name: `split-pay`. See [ADR-0022](docs/adr/0022-app-name-tabwick-and-domain-tabwick-app.md).

A mobile app (iOS + Android) and web preview for splitting expenses between friends — from a single bill to a multi-day trip.

## Structure

```
apps/mobile      Expo (React Native) — iOS, Android, web
apps/api         Hono API
apps/website     Astro — landing and legal pages (tabwick.app)
packages/shared  types, Zod schemas, split and settlement logic
packages/ui      design tokens and themes
docs/            specification, ADRs and the operations runbook (docs/runbook.md)
store/           store screenshot and promo video tooling (store/README.md)
```

## Run locally

Need: Node 26 (`nvm use`), pnpm 12, Docker.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env        # set BETTER_AUTH_SECRET: openssl rand -base64 32
cp apps/mobile/.env.example apps/mobile/.env
pnpm db:up        # Postgres :5432 (dev `splitpay` + test `splitpay_test`)
pnpm s3:up        # optional: S3 (RustFS) :9000 + bucket, for photos; without it photo routes = 503
pnpm api          # API http://localhost:3000, migrations auto-applied; sign-in OTP codes printed in its log
pnpm mobile       # Metro; press `w` = web http://localhost:8081
pnpm --filter @split-pay/mobile ios       # or `android` — native dev build (Expo Go won't work, Unistyles = native)
pnpm --filter @split-pay/website dev      # landing page (Astro) http://localhost:4321
```

- Real phone: `EXPO_PUBLIC_API_URL` = Mac's LAN IP; Android emulator: `http://10.0.2.2:3000` (same for `S3_ENDPOINT`, port 9000).
- Check: `pnpm typecheck && pnpm test` (API tests need `pnpm db:up`).
- Stop: `pnpm db:down`.
- Schema change (`apps/api/src/db/*`): `pnpm db:generate --name <change>`, commit new file in `apps/api/drizzle/`. Manual apply: `pnpm db:migrate`. Deployed API applies pending migrations on start (advisory lock), won't start if one fails.

## Support

The project is free and open source. If you'd like to support it — [GitHub Sponsors](https://github.com/sponsors/michalstaniecko).

## License

[AGPL-3.0](./LICENSE)
