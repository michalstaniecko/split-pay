# Operations runbook

How the hosted environments are set up, where the secrets live, and how to do the recurring operations: deploy, rotate a token, restore a backup, check error reporting.

Decisions behind this setup: [ADR-0012](adr/0012-self-hosting-on-coolify.md) (Coolify on a VPS), [ADR-0020](adr/0020-object-storage-on-cloudflare-r2-behind-s3-port.md) (Cloudflare R2 behind an S3 port), [ADR-0023](adr/0023-otp-emails-via-zeptomail-http-api.md) (OTP emails via ZeptoMail).

**No secrets in this file or anywhere in the repo.** They live in Coolify and in the owner's password manager (see [Secrets](#secrets)).

## Overview

| What | Where | Notes |
|---|---|---|
| API (staging) | Coolify on the Hetzner VPS, project `split-pay`, environment `staging` | `https://api-stage.splitpay.on.ihumbak.website`, built from `main`, auto deploy |
| API (production) | Same Coolify project, environment `production` | `https://api.tabwick.app`, built from `main`, **deployed by hand** (see [Deploys](#deploys)) |
| PostgreSQL 18 | Coolify resource `split-pay-postgres` (one instance) | One database per environment: `splitpay_staging`, `splitpay_production` |
| DNS | Hetzner DNS (`hydrogen`/`oxygen.ns.hetzner.com`) | `tabwick.app` and `api.tabwick.app`: `A` records to the VPS, no `AAAA`. The domain's nameservers point to Hetzner, which holds the zone (see [Production domain](#production-domain)) |
| Photo buckets | Cloudflare R2, EU jurisdiction | `split-pay-stage`, `split-pay-prod` |
| Database backups | Cloudflare R2, EU jurisdiction | `split-pay-backups`, written by Coolify's scheduled backups |
| Sign-in code emails | Zoho ZeptoMail, EU data centre | Domain `tabwick.app`, sender `no-reply@tabwick.app` |
| Error reporting | Sentry, EU region (`de.sentry.io`), org `ihumbakwebsite` | Projects `split-pay-api`, `split-pay-mobile` |
| Web app | Coolify, same project and environments | No public domain: reached through the website (ADR-0024) |
| Website | Coolify, same project and environments | Staging: `https://app-stage.splitpay.on.ihumbak.website`. Production: `https://tabwick.app`. See [Website](#website) (ADR-0024) |

Production went live on 2026-12-04. Its database started as a copy of `splitpay_staging`, with sessions, verifications and push tokens deleted, and its two photo objects copied by hand from `split-pay-stage` to `split-pay-prod` (see [Seed production from staging](#seed-production-from-staging)).

The working domain `splitpay.on.ihumbak.website` is for staging only. Don't send real invitations from it: group links contain the domain, so they break when it changes (ADR-0009).

## Production domain

Production runs on `tabwick.app` ([ADR-0022](adr/0022-app-name-tabwick-and-domain-tabwick-app.md), [ADR-0024](adr/0024-website-and-group-links-on-the-main-domain.md)). Everything that names the production host, in one place:

| Where | Setting | Value |
|---|---|---|
| Hetzner DNS | Zone `tabwick.app` (nameservers `hydrogen`/`oxygen.ns.hetzner.com` set at the registrar) | `A` records for `tabwick.app` and `api.tabwick.app` to the VPS, no `AAAA`; ZeptoMail's SPF, DKIM, DMARC and bounce records (see [ZeptoMail](#zeptomail)) |
| Coolify, API (production) | Domain | `https://api.tabwick.app` |
| Coolify, API (production) | Env | `BETTER_AUTH_URL=https://api.tabwick.app`, `WEB_URL=https://tabwick.app`, `WEB_AUTH_ORIGINS=https://tabwick.app`, `EMAIL_FROM=Tabwick <no-reply@tabwick.app>` (the default) |
| Coolify, website (production) | Domain | `https://tabwick.app` |
| Coolify, website (production) | Build variable | `SITE_URL=https://tabwick.app` |
| Coolify, web app (production) | Domain | None (reached through the website) |
| Coolify, web app (production) | Build variables | `EXPO_PUBLIC_WEB_URL=https://tabwick.app`, `EXPO_PUBLIC_API_URL=https://api.tabwick.app` |
| Coolify, web app (production) | Runtime | `API_URL=https://api.tabwick.app`, `APPLE_BUNDLE_ID=app.tabwick` and `ANDROID_PACKAGE=app.tabwick` (the defaults) |
| ZeptoMail | Domain | `tabwick.app` verified, bounce address on a subdomain of `tabwick.app` |
| Release builds | `apps/mobile/.env.production.local` | `EXPO_PUBLIC_WEB_URL=https://tabwick.app`, `EXPO_PUBLIC_API_URL=https://api.tabwick.app` (associated domain `applinks:tabwick.app`). Store credentials in `apps/mobile/.env.release.local`. Ship with `pnpm release:ios` / `pnpm release:android`, see *Building and releases* in `apps/mobile/AGENTS.md` |

`EXPO_PUBLIC_*` and `SITE_URL` are build variables: a change needs a **Redeploy** of the web app or website, not a restart. Native builds pick up a new host only when rebuilt.

## Cloudflare R2

### Buckets

| Bucket | Used by | Token |
|---|---|---|
| `split-pay-stage` | Staging API (photos) | `split-pay-stage-api` |
| `split-pay-prod` | Production API (photos) | `split-pay-prod-api` |
| `split-pay-backups` | Coolify database backups | `split-pay-backups` |

- Every bucket was created with **jurisdiction: European Union (EU)**. This can't be changed later. A new bucket must be created with *Specify jurisdiction → EU*, not with a location hint. You can check it from the S3 endpoint, which must contain `.eu.`: `https://<account-id>.eu.r2.cloudflarestorage.com`.
- **No public access** on any bucket: the `r2.dev` URL is disabled, there are no custom domains and no CORS rules. The phone only uses presigned URLs issued by the API (ADR-0020), and native apps don't need CORS.
- No lifecycle rules except Cloudflare's default that aborts unfinished multipart uploads. Our own jobs handle retention: photo retention in the API, backup retention in Coolify. (The API also runs a daily job deleting admin action log entries older than 12 months; that one is in Postgres, not R2.)
- The account has 2FA and a billing (usage) notification.

### Tokens

One **Account API token** per bucket. Each has **Object Read & Write** on that bucket only, a TTL of *Forever* and **no IP filter**. Phones upload through presigned URLs signed with the photo tokens, so an IP filter would block them. The backup token could later be limited to the VPS IP.

Because each token works on its own bucket only, the staging token gets `403 AccessDenied` on any other bucket.

### API environment variables

```
S3_ENDPOINT=https://<account-id>.eu.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=split-pay-stage            # or split-pay-prod
S3_ACCESS_KEY_ID=<token access key id>
S3_SECRET_ACCESS_KEY=<token secret>
S3_FORCE_PATH_STYLE=true
```

Without these variables, the photo routes answer 503.

> Known gap: photo uploads still use presigned POST, which R2 rejects (#63). Reads and deletes work.

### Rotate a token

1. Cloudflare → **R2 → Manage API tokens** → the token → **Roll**. Cloudflare shows the new secret once. Save it in the password manager.
2. Update the secret where it's used:
   - photo tokens: in the API app's environment variables in Coolify, then **Restart**;
   - backup token: in Coolify **Storages → `r2-backups`**, then **Validate Connection**.
3. Check: the next deploy or backup succeeds. For the backup token, also run the listing from [Restore a backup](#restore-a-backup).

### Move to another S3-compatible store

The API only talks to storage through the S3 port, so moving is a copy plus an env change (ADR-0020), and a CSP edit for the web app:

1. Create the buckets and tokens at the new provider.
2. Copy the objects with `rclone sync r2:<bucket> <new>:<bucket>`.
3. Point `S3_*` (and Coolify's backup storage) at the new provider and restart. Replace `https://*.r2.cloudflarestorage.com` in the web app's CSP (`img-src` and `connect-src` in `apps/mobile/docker/Caddyfile`, see [Security headers](#security-headers)) with the new endpoint and redeploy the web app, or browsers will block photos once the policy is enforced.
4. Run `rclone sync` once more for anything written during the switch, then delete the R2 buckets.

## Coolify

### Project layout

- Project `split-pay`, environments `staging` and `production`.
- Production resources, by name (use these names when talking about them):

  | Resource | What it is | Section |
  |---|---|---|
  | `api-prod-split-pay` | API, `https://api.tabwick.app` | [API application](#api-application) |
  | `app-prod-split-pay` | Web app: group links `/g/*` and `/.well-known/*`, no domain of its own | [Web app](#web-app) |
  | `www-prod-split-pay` | Website: landing and legal pages, `https://tabwick.app` | [Website](#website) |
  | `split-pay-postgres` | PostgreSQL, shared by both environments | [PostgreSQL](#postgresql) |

  `app-prod-split-pay` and `www-prod-split-pay` both answer on `tabwick.app`: the website forwards `/g/*` and `/.well-known/*` to the web app, so settings for those paths (`APPLE_*`, `ANDROID_*`, `API_URL`) belong on `app-prod-split-pay`.
- Source: the GitHub App `split-pay-github`, installed on `michalstaniecko/split-pay` only.
- **Preview deployments are off.** The repo is public: a preview deployment would build and run a stranger's pull request on the VPS, with the environment's secrets.

### PostgreSQL

- Resource `split-pay-postgres`, PostgreSQL 18 (the same version CI uses), **not publicly available**. Apps reach it over Coolify's internal Docker network through its internal hostname, shown in *Postgres URL (internal)*.
- One database and owner per environment. To create the production one, run this in the resource's **Terminal**:

  ```sql
  psql -U postgres   -- or the "Postgres User" shown in the resource
  CREATE USER splitpay_production WITH PASSWORD '<openssl rand -hex 24>';
  CREATE DATABASE splitpay_production OWNER splitpay_production;
  ```

  Use `-hex` passwords: base64 can contain `/`, `+` and `=`, which break `DATABASE_URL`. Put the real password between the quotes: to change it later, `ALTER USER splitpay_production WITH PASSWORD '<new>';`.

- To check a `DATABASE_URL` before deploying, run `psql "<url>" -c 'select current_user'` in the resource's **Terminal** with the internal hostname, not `localhost` (inside the container `localhost` connects without a password, so it proves nothing).

#### Seed production from staging

Done once, on 2026-12-04, before production had users. Stop the production API first, then in the resource's **Terminal**:

```sh
psql -U postgres -c 'DROP DATABASE splitpay_production;'
psql -U postgres -c 'CREATE DATABASE splitpay_production OWNER splitpay_production;'
pg_dump -U postgres -Fc splitpay_staging \
  | pg_restore -U postgres --no-owner --no-acl --role=splitpay_production -d splitpay_production --exit-on-error
psql -U postgres -d splitpay_production -c 'DELETE FROM "session"; DELETE FROM verification; DELETE FROM push_tokens; DELETE FROM push_queue;'
```

`--role` makes `splitpay_production` the owner of the restored objects, so the API can run later migrations. The `DELETE`s drop what belongs to staging devices. Photo rows only point at objects: copy the objects of verified rows (`select object_key from photos where verified_at is not null`) from `split-pay-stage` to `split-pay-prod` under the same key. Never do this once production has its own data.

### API application

| Setting | Value |
|---|---|
| Source | `split-pay-github` → `split-pay`, branch `main` |
| Build pack | Dockerfile |
| Base directory | `/` (the image is built from the repo root) |
| Dockerfile location | `/apps/api/Dockerfile` |
| Ports exposes | `3000` |
| Domain | Staging `https://api-stage.splitpay.on.ihumbak.website`, production `https://api.tabwick.app` (DNS `A` record to the VPS) |
| Health check | `GET /health` on port 3000 (the image also has its own `HEALTHCHECK`) |
| Auto deploy | Staging on. Production **Manual deployments only** (*Advanced → Deployment → Auto deploy*) |

Environment variables. All of them are runtime only, so leave **Build Variable** unchecked. Coolify keeps leading and trailing spaces in values, and a stray space breaks `DATABASE_URL` (see [Troubleshooting](#troubleshooting)). Staging values shown; production uses `splitpay_production`, `https://api.tabwick.app`, its own `BETTER_AUTH_SECRET`, `S3_BUCKET=split-pay-prod` with the `split-pay-prod-api` token, `SENTRY_ENVIRONMENT=production`, its own ZeptoMail token, `WEB_URL=https://tabwick.app` and `WEB_AUTH_ORIGINS=https://tabwick.app`:

```
PORT=3000
DATABASE_URL=postgres://splitpay_staging:<password>@<internal-host>:5432/splitpay_staging
BETTER_AUTH_URL=https://api-stage.splitpay.on.ihumbak.website
BETTER_AUTH_SECRET=<openssl rand -hex 32>       # changing it signs everyone out
ADMIN_EMAILS=<admin emails, comma-separated>
S3_*                                            # see Cloudflare R2
SENTRY_DSN=<DSN of split-pay-api>
SENTRY_ENVIRONMENT=staging
ZEPTOMAIL_TOKEN=<Send Mail token>                # see ZeptoMail; required in production
WEB_URL=https://app-stage.splitpay.on.ihumbak.website            # the website's origin; link previews send people there
WEB_AUTH_ORIGINS=https://app-stage.splitpay.on.ihumbak.website   # browser origins allowed to sign in to the admin panel (ADR-0028), https only
OVH_AI_ENDPOINTS_ACCESS_TOKEN=<AI Endpoints key> # optional, turns on receipt reading and the receipt check (ADR-0036, ADR-0038); see Receipt reading
GITHUB_ISSUES_TOKEN=<fine-grained token>         # optional, lets admins send feedback to GitHub; see Feedback
REVENUECAT_SECRET_API_KEY=<secret key>           # optional, turns on premium (ADR-0037); see Premium
REVENUECAT_WEBHOOK_AUTHORIZATION=<openssl rand -hex 32>  # needed with the key above
RECEIPT_CHECK=                                   # optional, `off` turns off the receipt check; see Receipt check
RECEIPT_READINGS_PER_ACCOUNT=                    # optional, readings per account in 24 hours, default 20
RECEIPT_READINGS_TOTAL=                          # optional, readings of all accounts in 24 hours, default 500
MIN_APP_VERSION_IOS=                             # optional, oldest supported app version (ADR-0033); see Minimum app version
MIN_APP_VERSION_ANDROID=
```

`WEB_URL` is only the link-preview target. `WEB_AUTH_ORIGINS` (comma-separated, #169) is the trusted browser origin list (ADR-0028): Better Auth accepts sign-in from them, and they get credentialed CORS on `/api/auth/*` and `/admin/*`, and read-only (`GET`/`HEAD`) credentialed CORS on `/me` (#196). A mutating request whose `Origin` is not on the list gets 403 on every API route (since #162; the native app sends no `Origin`). From them, sign-in codes go only to `ADMIN_EMAILS`. Set but empty = no sign-in on the web. Unset = the API falls back to `WEB_URL`'s origins and logs `[env] WEB_AUTH_ORIGINS not set: trusting WEB_URL …` at startup; this fallback is only for the migration, so set the variable. With `SENTRY_ENVIRONMENT=production`, an `http:` origin in the list logs `[env] … has an http: origin in production` at startup: remove it.

Push variables (`PUSH_SENDER`, `EXPO_ACCESS_TOKEN`): see [Push notifications](#push-notifications). Without `ZEPTOMAIL_TOKEN`, staging logs `[otp] ZEPTOMAIL_TOKEN not set` at startup and sign-in codes appear in the app's **Logs** in Coolify. Production refuses to start without it (see [ZeptoMail](#zeptomail)).

### Web app

The web build of `apps/mobile` (the group preview behind group links, and the admin panel at `/admin`, ADR-0028), served by Caddy (`apps/mobile/Dockerfile`, `apps/mobile/docker/`). It serves the SPA for every unknown path (`/g/*` included), proxies link preview crawlers asking for `/g/<token>` to the API's `/og/<token>`, and serves the universal link / App Link files for `/g/*`.

| Setting | Value |
|---|---|
| Source | `split-pay-github` → `split-pay`, branch `main` |
| Build pack | Dockerfile |
| Base directory | `/` |
| Dockerfile location | `/apps/mobile/Dockerfile` (not the website's: a build that runs `--filter @split-pay/website` and stops on `SITE_URL` has the wrong one) |
| Ports exposes | `8080` |
| Domain | None, and clear the `…sslip.io` one Coolify fills in. The website on `https://tabwick.app` (staging `https://app-stage.splitpay.on.ihumbak.website`) forwards `/g/*`, `/sign-in`, `/admin`, `/blocked`, `/_expo/*`, `/assets/*`, `/favicon.ico` and the association files to it over the internal network (ADR-0024, ADR-0028) |
| Health check | `GET /` on port 8080 (the image also has its own `HEALTHCHECK`) |
| Advanced | **Consistent Container Name** on, so the website reaches it at a fixed `http://<app uuid>:8080` (otherwise the name carries the deploy's timestamp and changes on every deploy). Deploys then stop the old container first: `/g/*` answers 502 for a few seconds |
| Auto deploy | Staging on, production manual |

Build variables. `EXPO_PUBLIC_*` values are inlined into the bundle, so check **Build Variable** for them. A change needs a **Redeploy**, not a restart. Staging values shown; production uses `https://tabwick.app`, `https://api.tabwick.app` and `production`:

```
EXPO_PUBLIC_WEB_URL=https://app-stage.splitpay.on.ihumbak.website       # required, https: the build fails otherwise
EXPO_PUBLIC_API_URL=https://api-stage.splitpay.on.ihumbak.website
EXPO_PUBLIC_APP_STORE_URL=                                         # optional, the "download the app" button
EXPO_PUBLIC_PLAY_STORE_URL=
EXPO_PUBLIC_SENTRY_DSN=<DSN of split-pay-mobile>
EXPO_PUBLIC_SENTRY_ENVIRONMENT=staging
```

Runtime variables (leave **Build Variable** unchecked), read by `apps/mobile/docker/entrypoint.sh` at startup:

```
API_URL=https://api-stage.splitpay.on.ihumbak.website   # required, origin only (no path): previews are proxied to <API_URL>/og/<token>; also the CSP connect-src
APPLE_TEAM_ID=8A9ZJPAGY8                                 # unset = no apple-app-site-association (404)
ANDROID_SHA256_FINGERPRINTS=<AA:BB:…>[,<…>]              # signing cert SHA-256, comma-separated; unset = no assetlinks.json (404)
CSP_REPORT_URI=<Security Headers URL of split-pay-mobile>  # optional, CSP violation reports to Sentry; see "Security headers"
# APPLE_BUNDLE_ID=app.tabwick                              # defaults
# ANDROID_PACKAGE=app.tabwick
```

For Android add both the upload key's and Google Play's app signing key's fingerprint (Play Console → *App integrity*). Without the files, `https://<host>/g/<token>` still works: it opens the web view instead of the app.

Then set `WEB_URL=<website origin>` (`https://app-stage.splitpay.on.ihumbak.website` on staging) on the API application, so link previews send people to the web view, and `WEB_AUTH_ORIGINS=<website origin>` so the admin panel can sign in.

**Native and EAS Update builds** need the same `EXPO_PUBLIC_WEB_URL` in the build environment. `app.config.ts` fails every production export (release bundles, `eas update`, the web image) unless it is an https URL, so shared links never fall back to `tabwick://` or a dev URL. Its https host is also what the app is associated with (`ios.associatedDomains`, an auto-verified Android intent filter for `/g/*`), so staging and production builds differ. Release builds read it from `apps/mobile/.env.production.local`, which has to be loaded into the shell before `expo prebuild` (prebuild ignores `.env*` files): see *Building and releases* in `apps/mobile/AGENTS.md`. Local dev uses `EXPO_PUBLIC_WEB_URL=http://localhost:8081` (`apps/mobile/.env.example`): links open the Metro web view and nothing is associated.

Check a deployment through the [website](#website)'s host (the web app has no domain):

```sh
curl -sI https://<host>/.well-known/apple-app-site-association   # 200, content-type: application/json, no redirect
curl -s  https://<host>/.well-known/assetlinks.json
curl -s -A facebookexternalhit/1.1 https://<host>/g/<token>       # the Open Graph page from the API
```

Verify on devices: Apple's CDN caches the association file (`https://app-site-association.cdn-apple.com/a/v1/<host>`), and on Android `adb shell pm get-app-links app.tabwick` should show the host as `verified`.

### Website

The static Astro site (`apps/website`, ADR-0024): landing page, privacy policy and terms of service, English at the root and Polish under `/pl/`. Its Caddy (`apps/website/Dockerfile`, `apps/website/docker/`) is the public entry for the domain. It forwards only `/g/*`, the admin panel's `/sign-in`, `/admin` and `/blocked` (with `X-Robots-Tag: noindex, nofollow`, ADR-0028), `/_expo/*`, `/assets/*`, `/favicon.ico` and the two association files to the [web app](#web-app) over the internal network, and serves everything else itself. Unknown paths, the app's `/groups/…` and `/profile` included, get the website's 404 page with status 404. A new public path of the web app must be added to the allowlist in `apps/website/docker/Caddyfile`.

| Setting | Value |
|---|---|
| Source | `split-pay-github` → `split-pay`, branch `main` |
| Build pack | Dockerfile |
| Base directory | `/` |
| Dockerfile location | `/apps/website/Dockerfile` |
| Ports exposes | `8080` |
| Domain | `https://app-stage.splitpay.on.ihumbak.website` (staging), `https://tabwick.app` (production) |
| Network | Same *Destination* as the web app, so `SPA_URL` resolves (see [Troubleshooting](#troubleshooting)) |
| Health check | `GET /` on port 8080 (the image also has its own `HEALTHCHECK`) |
| Auto deploy | Staging on, production manual |

Build variables (check **Build Variable**; the pages are static, so a change needs a **Redeploy**). Production: `SITE_URL=https://tabwick.app`:

```
SITE_URL=https://app-stage.splitpay.on.ihumbak.website   # required: canonical, hreflang and Open Graph URLs
APP_STORE_URL=                                       # optional, a store shows as coming soon while unset
PLAY_STORE_URL=
```

Runtime variables (leave **Build Variable** unchecked), read by `apps/website/docker/entrypoint.sh`:

```
SPA_URL=http://<web app uuid>:8080   # required: the web app on the internal network, origin only
```

The uuid is the last segment of the web app's URL in Coolify (`…/application/<uuid>`); the deployment log shows it too, as the image name (`Image not found (<uuid>:<commit>)`). With *Consistent Container Name* on, `docker ps --format '{{.Names}}' | grep <uuid>` on the VPS prints just the uuid. Check from the website's **Terminal**: `wget -qO- "$SPA_URL/g/test" | head -c 200` prints the web app's HTML (`bad address` means the two are on different networks). Set the web app's `EXPO_PUBLIC_WEB_URL` and the API's `WEB_URL` and `WEB_AUTH_ORIGINS` to the website's origin.

To move a domain from the web app to the website (as on staging), clear the web app's *Domains* and redeploy it first, then set the domain on the website and redeploy that. Two services with the same domain conflict in Coolify's proxy.

Check a deployment:

```sh
curl -s  https://<host>/ | grep -o '<title>[^<]*'                  # landing page in the HTML, no JS needed
curl -sI https://<host>/pl/privacy                                  # 200
curl -sI https://<host>/admin                                       # 200, the web app's index.html and X-Robots-Tag: noindex, nofollow
curl -sI https://<host>/profile                                     # 404, the website's 404 page
curl -sI https://<host>/g/<token>                                   # 200, the web app's index.html
curl -sI https://<host>/.well-known/assetlinks.json                 # 200 and application/json (via the web app)
curl -s -A facebookexternalhit/1.1 https://<host>/g/<token>        # the Open Graph page from the API
curl -sI https://<host>/app-ads.txt                                 # 200, content-type: text/plain; charset=utf-8, no redirect
curl -s  https://<host>/app-ads.txt                                 # google.com, pub-<publisher ID>, DIRECT, f08c47fec0942fa0
```

`/app-ads.txt` is `apps/website/public/app-ads.txt`, served by the website's `file_server` (Caddy picks `text/plain` from the extension). AdMob reads it from the developer website in the store listings (`tabwick.app`) to verify the app's authorised sellers, so it must stay at the root of the production domain.

In a browser, `/g/<token>` opens the group preview, and any other app route reached inside it reloads to `/`. `/admin` opens the admin panel (signed out: the sign-in screen; codes go only to `ADMIN_EMAILS`).

### Security headers

Both Caddyfiles set security headers on every response (#161), the admin panel (`/sign-in`, `/admin`, `/blocked`) included. They stop other sites from framing the pages (clickjacking of one-click admin actions such as *dismiss report* and *unblock*).

| Header | Value |
|---|---|
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Content-Security-Policy` (website pages) | Enforced, full policy: no scripts, inline styles, everything else from `'self'`, `frame-ancestors 'none'` (`apps/website/docker/Caddyfile`, snippet `website_csp`) |
| `Content-Security-Policy` (web app paths) | Enforced, full policy (`apps/mobile/docker/Caddyfile`): scripts from `'self'`, inline styles (react-native-web, Unistyles), images from `'self'`, `data:`, `blob:` and `https://*.r2.cloudflarestorage.com` (presigned photo URLs), `connect-src` `'self'`, `blob:` (picked photo read before upload), `API_URL`, `https://*.r2.cloudflarestorage.com` (presigned photo upload) and `https://*.ingest.de.sentry.io`; `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`; `report-uri` from `CSP_REPORT_URI`, if set |

The web app's policy was report-only until a browser run against production (2026-12-17: `/sign-in`, `/admin`, `/blocked`, `/g/<token>`, signed out) showed no violation except one `script-src` `eval` message: zod probing `new Function("")` to decide whether to JIT its validators. The web app now sets zod's `jitless` before any schema is built (`apps/mobile/src/lib/zod-config.web.ts`, imported first in `apps/mobile/index.ts`), so zod skips the probe and the console should show no CSP message at all. Its `connect-src` takes the API origin from the web app's runtime `API_URL`, so `API_URL` must be the public API origin (the one in `EXPO_PUBLIC_API_URL`). The website's Caddy replaces, rather than duplicates, `X-Frame-Options`, `nosniff` and `Referrer-Policy` on the paths it forwards, and leaves the web app's CSP headers alone.

When the web app starts loading something new (another API, CDN, font host or storage provider), add its origin to the matching directive in `apps/mobile/docker/Caddyfile`, or browsers will block it. If a change breaks the web app, look for `Refused to …` CSP errors in the browser console on `/g/<token>` (a group with receipt photos and avatars) and on `/admin` (signed in, with an open photo report). To trial a policy change without blocking, send it as `Content-Security-Policy-Report-Only` first.

**Rollback:** if the enforced policy breaks the web app in production and the missing source isn't obvious, rename `Content-Security-Policy` to `Content-Security-Policy-Report-Only` in `apps/mobile/docker/Caddyfile` and deploy the web app (`pnpm deploy:prod web`). Browsers then only log violations; `frame-ancestors` is ignored in report-only, but `X-Frame-Options DENY` still blocks framing. Fix the policy, then move it back.

**Violation reports:** set the runtime variable `CSP_REPORT_URI` on the web app (staging and production; **Restart** is enough) to the *Security Headers* URL of the Sentry project `split-pay-mobile` (*Project Settings → Security Headers → Report URI*, `https://o<org>.ingest.de.sentry.io/api/<project>/security/?sentry_key=<key>`), with `&sentry_environment=staging` or `production` appended. `entrypoint.sh` adds it to the CSP as `report-uri`; unset = no reports. A malformed value (no `https://`, spaces, `;`, `,` or quotes) is logged at startup (`web: CSP_REPORT_URI …`) and left out. Reports show up in Sentry as `csp` issues, one per blocked directive and source.

Check a deployment:

```sh
curl -sI https://<host>/admin | grep -iE 'content-security|x-frame|x-content-type|referrer'   # all four
curl -sI https://<host>/      | grep -iE 'content-security|x-frame|x-content-type|referrer'   # the website's CSP
curl -sI https://<host>/      | grep -i strict-transport-security                              # HSTS, see below
```

**HSTS** (`Strict-Transport-Security`) is not set by the Caddyfiles: TLS ends at Coolify's proxy (Traefik), which sends it, so it only ever goes out over HTTPS (#198). Traefik headers middlewares `hsts-www` (website and web app, `tabwick.app`) and `hsts-api` (`api.tabwick.app`), attached in Coolify's *Container Labels* to the HTTPS routers. Rolled out with `max-age=300` on 2026-12-14, then raised.

| Host | Header | Checked |
|---|---|---|
| `https://tabwick.app/` (also `/admin`, `/sign-in`, `/g/*`) | `max-age=31536000` | 2026-12-17 |
| `https://api.tabwick.app/version` | `max-age=31536000` | 2026-12-17 |

No `includeSubDomains` and no `preload`: preload is hard to undo, and `includeSubDomains` needs every `*.tabwick.app` host on HTTPS first. If the header disappears, check the middleware labels on `www-prod-split-pay` and `api-prod-split-pay`.

### Deploys

- A merge to `main` deploys **staging** through the GitHub App webhook. **Production** apps are set to *Manual deployments only*: once staging looks right, press **Deploy** on the production API, web app and website (API first when a release has migrations).
- **`pnpm deploy:prod`** does the production deploy through the Coolify API (`scripts/deploy-prod.sh`): API first, it waits until `https://api.tabwick.app/version` reports the new head of `main`, then the web app and the website. `pnpm deploy:prod api` (or `web`, `www`) deploys only those. It refuses when staging does not yet run every `apps/api` / `packages/shared` commit on `main` (untested), and stops before the web app when the API keeps the old container. Run `--dry-run` first: it prints the plan and checks the token without deploying. Agents deploy only through this script.
  - The token lives in the macOS Keychain, service `tabwick-coolify-deploy`, never in a file: `security add-generic-password -a "$USER" -s tabwick-coolify-deploy -w` (prompts for it). Create it in Coolify (*Keys & Tokens → API tokens*) with the **`deploy`** permission only: it can start deployments but cannot read secrets or change resources. Add **`read`** (not `read:sensitive`) if the script should follow the web app and website deployments too; with `deploy` alone it reports them as queued and you check them in Coolify.
  - Coolify's address and the three app uuids live outside the repo in `~/.config/split-pay/coolify-prod.env` (mode 600): `COOLIFY_URL`, `COOLIFY_API_UUID`, `COOLIFY_WEB_UUID`, `COOLIFY_WWW_UUID`. A uuid is the last segment of the application's URL in Coolify (`…/application/<uuid>`).
  - `.claude/settings.json` allows `pnpm deploy:prod` and denies reading the token (`security find-generic-password`) and that config directory, so an agent can deploy without ever seeing the token.
- On startup the API applies pending migrations under a Postgres advisory lock, then starts serving (#64).
- If startup fails (for example a broken `DATABASE_URL` or a failing migration), the new container never becomes healthy. Coolify then **keeps the old container running** and logs `New container is not healthy, rolling back`. Read the *Container logs* part of the deployment log.
- Environment variables are read at startup only, so after changing one, use **Restart** (or **Redeploy**).
- **Which commit runs**: `pnpm deploy:status` (or `pnpm deploy:status prod`) fetches `origin`, asks both APIs and lists the `apps/api` / `packages/shared` commits on `origin/main` each one lacks. By hand: `curl -s https://api.tabwick.app/version` (staging: its own API domain) answers `{"commit":"<sha>"}`, then `git log --oneline <sha>..origin/main -- apps/api packages/shared` lists API changes that are merged but not deployed. The SHA comes from `SOURCE_COMMIT`, which Coolify sets in the running container on every deploy (the same variable Sentry takes its release from), so nothing has to be enabled: leave *Advanced > Build > Source commit availability* (*Include source commit in build*) off, it only adds the variable to the Docker build and breaks the layer cache. `{"commit":null}` means the container has no usable `SOURCE_COMMIT`; check *Environment Variables* for a user-defined `SOURCE_COMMIT` overriding it. A 404 means the deployed API predates the endpoint.
- `pnpm release:ios` / `pnpm release:android` read the same endpoint (the `EXPO_PUBLIC_API_URL` of the build env) and print an **API WARNING** when the API lacks `apps/api` or `packages/shared` commits that the app build has: deploy the production API before shipping a build that needs them.

### Testing a release branch on production

Test builds of a release branch (`release/X.Y.Z`, see *Release branches* in `CLAUDE.md`) use the production API, which normally deploys `main`. Running the release branch there also shows whether the app versions already installed keep working on the new API, which they must ([ADR-0033](adr/0033-older-app-versions-version-headers-minimum-version-in-app-notices.md): the API only grows).

1. Merge every API change into the release branch and wait for green CI. Migrations must only add: going back to `main` does not undo them.
2. In Coolify, set the branch of `api-prod-split-pay` to `release/X.Y.Z` and press **Deploy**. `pnpm deploy:prod` cannot do this: it expects the head of `main`.
3. Check that `curl -s https://api.tabwick.app/version` reports the head of the release branch, then build. The release scripts print no **API WARNING** when it does.
4. After later API fixes on the release branch, press **Deploy** again.
5. Once the release PR is merged, set the branch back to `main` and run `pnpm deploy:prod`.

### Minimum app version

Every request from the app names its build in `X-App-Version` (the `version` from `app.json`) and `X-App-Platform` (`ios` / `android`), and the API refuses store builds older than `MIN_APP_VERSION_IOS` / `MIN_APP_VERSION_ANDROID` ([ADR-0033](adr/0033-older-app-versions-version-headers-minimum-version-in-app-notices.md)). Such a build gets `426 {"code":"APP_UPDATE_REQUIRED"}` on every route except `/app-config`, `/flags` and `/version`, and shows a blocking screen with a button to its store page. Its outbox stays on the device and is sent after the update. Unset or empty = no minimum for that platform. The web export sends no headers and is never refused. Check the current values with `curl -s https://api.tabwick.app/app-config`.

Raising it locks everyone below it out until they update, so it is the last step of a change, never the first:

1. The new version is live in the store (App Store review passed, Play rollout at 100%).
2. The old version's share is negligible. Sentry (`split-pay-api`) tags errors from the app with `app.platform` and `app.version`; use *Tags* on an issue, or search `app.version:1.0.0`.
3. Set the variable on the production API (*Environment Variables*, not a Build Variable) to the oldest version that should keep working, as `MAJOR.MINOR.PATCH`, e.g. `MIN_APP_VERSION_IOS=1.2.0`. iOS and Android are separate: raise only the platform that needs it.
4. **Restart** the API. A value that is not `MAJOR.MINOR.PATCH` stops the start with `[env] MIN_APP_VERSION_… must be a version like 1.2.0`, and Coolify keeps the old container (see [Deploys](#deploys)).
5. Check: `curl -s https://api.tabwick.app/app-config` shows the new minimum, and `curl -s -o /dev/null -w '%{http_code}\n' -H 'X-App-Platform: ios' -H 'X-App-Version: <a version below it>' https://api.tabwick.app/health` prints `426`.

To undo, lower or clear the variable and **Restart**. Apps already showing the update screen leave it on their next start.

### In-app notices

The API shows notices to chosen app versions, as a banner above the group list in the inbox or as a modal shown once ([ADR-0033](adr/0033-older-app-versions-version-headers-minimum-version-in-app-notices.md)). Add, edit and end notices in the admin panel (`https://tabwick.app/admin` or the app's Profile → *Powiadomienia w aplikacji*); each change goes to the admin action log. Days in the form are whole days in the time zone of the device you use, and the last day is included.

A notice is a row in `app_notices`. `/app-config` serves it to a store build when:

- its platform is in `platforms` (`ios`, `android`; the web never gets notices);
- its version is at most `max_version` and at least `min_version` (if set), both `MAJOR.MINOR.PATCH`;
- now is at or after `starts_at` and before `ends_at` (either may be null).

If the panel is unavailable, use SQL in the `split-pay-postgres` **Terminal** (`psql -U postgres -d splitpay_production`); it skips the panel's checks and the action log. A soft update prompt for everyone on 1.3.0 or older, with a button to the store page:

```sql
INSERT INTO app_notices (max_version, platforms, presentation, dismissible, action, text)
VALUES (
  '1.3.0',
  '{ios,android}',
  'banner',              -- or 'modal', shown once
  true,                  -- false: the banner stays until the notice ends
  '"store"',             -- the store page; '{"url": "https://…"}' for a link; NULL for no button
  '{"en": {"title": "A new version is available", "body": "Update for the latest fixes.", "actionLabel": "Update"},
    "pl": {"title": "Nowa wersja aplikacji", "body": "Zaktualizuj, żeby mieć najnowsze poprawki.", "actionLabel": "Zaktualizuj"}}'
)
RETURNING id;
```

`text.en` is required; the app falls back to it when the app's language has no text. To target one broken version, set `min_version` and `max_version` to it. Times are `timestamptz`, e.g. `ends_at = '2027-02-01 00:00+01'`.

- **Check:** `curl -s -H 'X-App-Platform: ios' -H 'X-App-Version: 1.3.0' https://api.tabwick.app/app-config` lists the notice. A row that does not parse (a version like `1.3`, no `en` text) is left out and logged as `[app-notices] row <id> is not a valid notice` in the API's **Logs**; the panel shows it as invalid and can only end it.
- **When apps see it:** on their next start or within the hour. The app keeps the last answer for its own version, so an update prompt disappears as soon as the user updates.
- **End a notice:** *Zakończ* in the panel, or `UPDATE app_notices SET ends_at = now() WHERE id = '<id>';`.
- **Change the text:** fix a typo in place. To show the notice again to people who dismissed it, end it and insert a new one: dismissals are kept on the device by `id`.

### Troubleshooting

| Symptom | Cause |
|---|---|
| `[db] migration failed, not starting … getaddrinfo EAI_AGAIN ' <host>'` (note the space) | A stray space or newline in `DATABASE_URL` |
| `getaddrinfo EAI_AGAIN <host>` without a space | The app and the database are on different Docker networks: give both the same *Destination*. Dockerfile apps join their destination's network on their own; *Connect To Predefined Network* exists only for Docker Compose resources and services |
| `password authentication failed for user …` | The password in `DATABASE_URL` differs from the database user's: check it as in [PostgreSQL](#postgresql) |
| `wget: can't connect to remote host (127.0.0.1)` in the health check | The API didn't start: read the container logs above it |
| Photo routes answer 503 | `S3_*` not set |
| Sign-in codes appear in the API log instead of email | `ZEPTOMAIL_TOKEN` unset (outside production), or set without a **Restart** afterwards (#117) |
| `Missing environment variable ZEPTOMAIL_TOKEN` at startup | `SENTRY_ENVIRONMENT=production` without `ZEPTOMAIL_TOKEN`: set it and **Restart** |
| Sentry `ZeptoMail request failed (ERR_INVALID_URL)` | `ZEPTOMAIL_API_URL` is not a full URL (e.g. the bare host from the console, or a leading space): use `https://…`, or unset it for the default |
| Sentry `terminating connection due to administrator command` (code `57P01`), handled, tag `db: connection` | Postgres ended the API's connections: a restart of `split-pay-postgres` or `pg_terminate_backend`. The API stays up (#187): requests fail while the database is down and work again once it is back, as the pool drops the dead connections and opens new ones. A burst of these at once on staging and production is a restart; nothing to do unless they keep coming |

## Backups

### Setup

- Coolify **Storages → `r2-backups`**: the `split-pay-backups` bucket with the backup token. The endpoint is the `.eu.` one and the region is `auto`.
- `split-pay-postgres` → **Backups**: `splitpay_staging,splitpay_production`, saved to S3 storage `r2-backups`. Until the public launch the schedule is every third day, `0 0 */3 * *` (server time; day-of-month steps, so the gap is shorter across a month end). **At launch, switch it to daily** (`0 3 * * *`). Retention is set in the same screen, locally and in S3.
- Backups are `pg_dump` custom-format files (`.dmp`) stored at:

  ```
  split-pay-backups/data/coolify/backups/databases/<team>/split-pay-postgres-<resource-id>/pg-dump-<database>-<timestamp>-<id>.dmp
  ```

  `<resource-id>` is the Coolify resource ID of the database. If the database resource is ever re-created, new backups go to a new folder, but older backups stay in the old one.

### Restore a backup

This restores from R2 on any machine with Docker, with no access to the VPS. It covers the case where the VPS is lost. Credentials come from a local env file with the backup token, the same format as the [API variables](#api-environment-variables) with `S3_BUCKET=split-pay-backups`. Keep the file `chmod 600` and outside the repo, e.g. `~/.config/split-pay/r2-backups.env`.

```bash
mkdir -p /tmp/split-pay-restore && cd /tmp/split-pay-restore

# rclone in Docker, configured from the env file (credentials are never printed)
r2() (
  set -a; . "$HOME/.config/split-pay/r2-backups.env"; set +a
  docker run --rm -v "$PWD:/data" \
    -e RCLONE_CONFIG_R2_TYPE=s3 -e RCLONE_CONFIG_R2_PROVIDER=Cloudflare \
    -e RCLONE_CONFIG_R2_ACCESS_KEY_ID="$S3_ACCESS_KEY_ID" \
    -e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$S3_SECRET_ACCESS_KEY" \
    -e RCLONE_CONFIG_R2_ENDPOINT="$S3_ENDPOINT" -e RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true \
    rclone/rclone:latest "$@"
)

r2 lsl r2:split-pay-backups                                   # 1. find the newest .dmp
r2 copyto r2:split-pay-backups/<path-to-dump>.dmp /data/backup.dmp   # 2. download it

# 3. restore into a throwaway PostgreSQL 18
docker run -d --name splitpay-restore -e POSTGRES_PASSWORD=restore -e POSTGRES_DB=restore \
  -v "$PWD/backup.dmp:/backup.dmp:ro" postgres:18-alpine
until docker exec splitpay-restore pg_isready -U postgres -d restore -q; do sleep 1; done
docker exec splitpay-restore pg_restore -U postgres -d restore --no-owner --no-acl --exit-on-error /backup.dmp

# 4. check it
docker exec splitpay-restore psql -U postgres -d restore -c 'select count(*) from drizzle.__drizzle_migrations'
docker exec splitpay-restore psql -U postgres -d restore -c '\dt'

# 5. clean up
docker rm -f splitpay-restore && rm backup.dmp
```

To recover a real environment, restore into an **empty** database created as in [PostgreSQL](#postgresql) (as its owner: `pg_restore -U <owner> -d <database> --no-owner --no-acl --exit-on-error <file>`). Then point the app's `DATABASE_URL` at it. Never restore over a live database.

### Last restore test

| Date | Backup | Result |
|---|---|---|
| 2026-11-25 | `splitpay_staging` | `pg_restore` exit 0; 14/14 migrations, 21 tables, 7449 `ecb_rates` rows (2025-11-25 to 2026-11-25) |
| 2026-12-04 | `splitpay_production` (first backup, right after seeding from staging) | `pg_restore` exit 0; 16 migrations, 21 tables, 2 users, 4 groups, 13 entries, 2 photos, 0 sessions, 7652 `ecb_rates` rows (2025-11-25 to 2026-12-04) |

Repeat the test after big schema changes and at least before the public launch. Add a row to this table each time.

## ZeptoMail

Sign-in codes are emailed through Zoho ZeptoMail's HTTP API (ADR-0023), EU data centre. Zoho is a processor of the recipients' email addresses (privacy policy).

### Setup

1. ZeptoMail console (EU account, `zeptomail.zoho.eu`) → **Domains** → add `tabwick.app`. Add the SPF and DKIM records it shows in **Hetzner DNS** and wait until both are verified. Add a DMARC record too (`_dmarc` `TXT` `v=DMARC1; p=none;` to start), which Gmail and Yahoo expect.
2. **Mail Agents** → one agent per environment (a token per environment, see [Secrets](#secrets)) → set a **bounce address** (a subdomain of `tabwick.app`, with the CNAME record ZeptoMail shows).
3. Same agent → **SMTP/API** → **API** (not SMTP: the API calls the HTTP API, ADR-0023) → copy the **Send Mail token**, and check the API host shown there. Save the token in the password manager.

Check the records with `dig +short TXT tabwick.app @oxygen.ns.hetzner.com` (SPF) and `dig +short TXT _dmarc.tabwick.app @oxygen.ns.hetzner.com`.

> ZeptoMail only sends from a verified domain, so `tabwick.app` must be verified before production's `EMAIL_FROM` uses it. SPF, DKIM, DMARC and the bounce record are needed before the public launch.

### API environment variables

| Variable | Value |
|---|---|
| `ZEPTOMAIL_TOKEN` | Send Mail token (with or without the `Zoho-enczapikey ` prefix). Required in production: with `SENTRY_ENVIRONMENT=production` and no token the API refuses to start (`Missing environment variable ZEPTOMAIL_TOKEN`), so Coolify keeps the old container (see [Deploys](#deploys)). Elsewhere, unset = codes go to the log and the API prints `[otp] ZEPTOMAIL_TOKEN not set` at startup (#117) |
| `ZEPTOMAIL_API_URL` | Optional. Base URL with `https://`, default `https://api.zeptomail.eu`. Set it only if the console shows another host |
| `EMAIL_FROM` | Optional. Default `Tabwick <no-reply@tabwick.app>`. Must be on a verified domain |
| `WEB_URL` | The website's origin. Link previews (`/og/:token`) send people there. Does not allow sign-in |
| `WEB_AUTH_ORIGINS` | Comma-separated browser origins allowed to sign in to the admin panel (ADR-0028, #169), https only. Set but empty = no web sign-in. Unset = falls back to `WEB_URL` with a startup warning (migration only). An `http:` origin with `SENTRY_ENVIRONMENT=production` logs a startup warning |
| `REVIEW_ACCOUNT_EMAIL` | Optional, production only, for store review (#120). Sign-in email of the store reviewer account. Codes requested for it are never emailed. Set together with `REVIEW_ACCOUNT_OTP` |
| `REVIEW_ACCOUNT_OTP` | Optional, production only, for store review. Exactly 6 digits: the sign-in code for `REVIEW_ACCOUNT_EMAIL`. Only one of the two set, a code that isn't 6 digits, or a `REVIEW_ACCOUNT_EMAIL` that is also in `ADMIN_EMAILS` (case-insensitive, #163) stops the start (`[env] REVIEW_ACCOUNT_…`). Both unset = off. Keep it in the password manager |
| `SIGN_IN_LIMITS` | Optional. `off` drops the per-IP and per-email limits on sign-in codes (ADR-0031) and logs `[auth] SIGN_IN_LIMITS=off` at start. For internal testing before the store launch only: set it back to `on` (or unset it) before the app is public. Unset = `on`. Any other value stops the start |

### Store reviewer account

Google Play and App Store reviewers can't read a sign-in code sent to our inbox, so production has a fixed account with a fixed code (#120). The reviewer requests a code for `REVIEW_ACCOUNT_EMAIL` in the app as usual, then enters `REVIEW_ACCOUNT_OTP`. It is an ordinary account: the code still expires and allows 3 attempts per request, blocking applies, and if the reviewer deletes it the next sign-in creates a fresh one. Set the same email and code in **Play Console → App content → App access** and **App Store Connect → App Review Information → Sign-in required**. Don't set the variables on staging.

**Rotate the code:** change `REVIEW_ACCOUNT_OTP` in Coolify, **Restart**, then update the code in Play Console and App Store Connect. A review in progress uses the old code, so rotate between reviews.

### Check that codes arrive

Request a sign-in code in the app for a mailbox you can read, or without the app:

```sh
curl -s -X POST https://api.tabwick.app/api/auth/email-otp/send-verification-otp \
  -H 'content-type: application/json' -H 'accept-language: pl' \
  -d '{"email":"<your mailbox>","type":"sign-in"}'
```

The answer is always `{"success":true}`, whether or not the email went out (the API doesn't wait for delivery). The email arrives within a minute in the app's language (Polish or English). If it doesn't: the API log shows `[otp] delivery failed`, and Sentry has an issue tagged `job: otp-email` with the HTTP status (401 = wrong token or host, 4xx with a verified domain = check `EMAIL_FROM`). ZeptoMail → **Reports / Logs** shows bounces.

To check a token or a newly verified domain without the app, run the live test from `apps/api` with the variables in `.env`. It sends one Polish and one English email:

```
ZEPTOMAIL_LIVE_TEST=1 ZEPTOMAIL_LIVE_TO=<your mailbox> \
node --env-file=.env ../../node_modules/vitest/vitest.mjs run src/otp-email/zeptomail.live.test.ts
```

### Sign-in code limits

[ADR-0031](adr/0031-sign-in-code-limits.md): 5 codes per email per hour (Postgres), 5 code requests and 10 sign-in attempts per IP per 10 minutes (memory, reset on restart), 3 attempts per code. Over a limit the API answers `429` and the app shows "Too many attempts. Please try again in a few minutes." (builds before #255 show "Couldn't send the code" or "Invalid or expired code" instead). A locked-out user waits for the hour to end, or an operator clears their counter. `SIGN_IN_LIMITS=off` turns the per-email and per-IP limits off while it is set (3 attempts per code still apply). Anyone who knows an email can lock it out this way (ADR-0031), so expect it as an abuse pattern.

To clear one email's counter, compute its hash in the API resource's **Terminal** (the table stores an HMAC keyed with `BETTER_AUTH_SECRET`, never the email):

```sh
node -e "console.log(require('node:crypto').createHmac('sha256', process.env.BETTER_AUTH_SECRET).update(process.argv[1].trim().toLowerCase()).digest('hex'))" 'user@example.com'
```

Then, in the Postgres resource's **Terminal**:

```sh
psql -U postgres -d splitpay_production -c "DELETE FROM sign_in_code_sends WHERE email_hash = '<hash>';"
```

The per-IP limit takes the client IP from the last `X-Forwarded-For` hop, which Traefik appends. **Check it after a deploy that changes the proxy** (and once for #164). Use password-reset requests for made-up addresses: they create no account and send no email, and that endpoint allows 3 per IP per 60 s:

```sh
for i in 1 2 3 4; do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST https://api.tabwick.app/api/auth/email-otp/request-password-reset \
    -H 'content-type: application/json' -H "x-forwarded-for: 192.0.2.$i" \
    -d "{\"email\":\"ip-check-$i-$RANDOM@example.com\"}"
done
```

Expected: `200 200 200 429`. Four `200`s mean the spoofed header changed the IP: check that the API's domain goes only through Coolify's Traefik (no published container port, no Cloudflare proxy) and that nothing else in front adds hops. Wait a minute before running it again.

### Rotate the token

Mail Agent → **SMTP/API** → generate a new Send Mail token, update `ZEPTOMAIL_TOKEN` in Coolify, **Restart**, check that codes arrive, then delete the old token.

## Receipt reading

The API sends a receipt photo to a vision model on OVHcloud AI Endpoints when a user taps "Odczytaj kwoty" (ADR-0036). It is billed per token to the Public Cloud project of the key.

### Setup

1. In the OVHcloud Control Panel open *Public Cloud → AI Endpoints → API keys* and create a key per environment (`tabwick-staging`, `tabwick-production`). A key has an expiry date: put a reminder in the calendar.
2. Check which vision models there are. The list also comes without a key, so only step 3 shows that the key works. The id must match `OVH_AI_RECEIPT_MODEL` exactly, including upper and lower case:

   ```sh
   curl -s https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/models -H "Authorization: Bearer $OVH_AI_ENDPOINTS_ACCESS_TOKEN" | jq -r '.data[].id' | grep -i vl
   ```

3. Read a real receipt with the same code the API runs, and compare the printed lines with the photo:

   ```sh
   OVH_LIVE_RECEIPT=/path/to/receipt.jpg OVH_AI_ENDPOINTS_ACCESS_TOKEN=… \
     pnpm --filter @split-pay/api exec vitest run src/receipt-reading/ovh.live.test.ts
   ```

4. Add the variables to the API in Coolify (runtime only) and **Restart**.
5. `GET /flags` answers `"receiptReading": true`. The app refreshes its flags within an hour or on restart.

| Variable | Needed | Value |
|---|---|---|
| `OVH_AI_ENDPOINTS_ACCESS_TOKEN` | To turn reading on | The access key. Unset = reading is off, `/flags` says so, and the app offers only typing by hand |
| `OVH_AI_RECEIPT_MODEL` | No | Model id, default `qwen3-vl-30b-a3b`. It has to accept images, support a JSON schema (structured output) and give boxes on a 0–1000 grid, like the Qwen3-VL family |
| `OVH_AI_ENDPOINTS_URL` | No | Base URL, default `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1` |
| `RECEIPT_READINGS_PER_ACCOUNT` | No | Readings per account in any 24 hours, default 20 |
| `RECEIPT_READINGS_TOTAL` | No | Readings of all accounts together in any 24 hours, default 500. This caps the bill, however many accounts someone makes. `0` stops reading. Anything but a whole number stops the API start |

Reading also needs the photo bucket (`S3_*`): the API reads the photo from it.

### Limits and usage

The admin panel (*Zużycie AI*) shows readings and tokens for the last 24 hours against the limits, and for the last 30 days by day, model and account. Failed and unreadable answers count too, because OVHcloud bills them. A request that got no answer (e.g. a timeout) counts as a reading but has no tokens, so the bill can be slightly higher.

The limits count readings, not money. OVHcloud's own bill is in *Public Cloud → AI Endpoints*.

### When reading fails

- To turn it off, remove `OVH_AI_ENDPOINTS_ACCESS_TOKEN` and **Restart**. Typing amounts by hand keeps working.
- Failures are in Sentry under `job: receipt-reading` with the HTTP status: 401/403 = a wrong or expired key, 404 = the model id is wrong or retired, 429 = over the limit of 400 requests a minute per project and model.
- OVHcloud retires models. Before changing the model, run step 3 on a few receipts with the new id.

## Receipt check

With the same key, the API sends a small copy of every receipt photo newly attached to an entry to OVHcloud's vision model (ADR-0038). Photos that don't look like receipts appear in the admin panel under *Zgłoszenia* as "To chyba nie jest paragon". "Zdjęcie jest w porządku" clears the notice the user sees; "Usuń zdjęcie" deletes the photo.

| Variable | Needed | Value |
|---|---|---|
| `RECEIPT_CHECK` | No | `off` turns the check off and leaves receipt reading on. Default `on`. Any other value stops the API start |
| `OVH_AI_RECEIPT_CHECK_MODEL` | No | Model id, default `qwen3-vl-30b-a3b`. It has to accept images and support a JSON schema |

- It is on as soon as `OVH_AI_ENDPOINTS_ACCESS_TOKEN` and `S3_*` are set; `GET /flags` then answers `"receiptCheck": true`, which makes the app ask for consent before the first photo.
- It has no limit of its own; uploads are limited to 50 photos per account in 24 hours. Tokens are in the admin panel under *Zużycie AI*.
- A failed check is tried again after 5 minutes, three times in all, then the photo is left unchecked. Failures are in Sentry under `job: receipt-check`, with the same statuses as receipt reading.
- Photos added more than 24 hours ago are never checked, so turning the check on sends at most the last day's photos.
- Before changing the model, run it on a folder of photos (names starting with `receipt` must pass, the others must be flagged):

  ```sh
  OVH_LIVE_CHECK_PHOTOS=/path/to/folder OVH_AI_ENDPOINTS_ACCESS_TOKEN=… \
    pnpm --filter @split-pay/api exec vitest run src/receipt-check/ovh.live.test.ts
  ```

## Premium

One-time purchases of premium access (ADR-0037). The stores take the payment, RevenueCat tracks it, and the API gives access. Without the variables below there is no premium and every feature is free.

### Setup

1. **App Store Connect**: sign the *Paid Apps* agreement and fill in the tax and bank details. In the app, *In-App Purchases → +*, type **Non-Consumable**, product ID e.g. `tabwick_premium`, with a price, names in Polish and English and a review screenshot of the premium screen. The first in-app purchase is submitted together with an app version.
2. **Google Play Console**: set up the payments profile. Play lets you create products only after a build with the billing library is uploaded, so first send a build from this version to the internal track. Then create a **one-time product** with the same ID, set the price and activate it.
3. **RevenueCat**: a project with two apps, App Store (`app.tabwick`, with the in-app purchase key from App Store Connect) and Play Store (`app.tabwick`, with a Google service account). Then:
   - *Entitlements*: one with the identifier exactly `premium`, with both products attached.
   - *Offerings*: the current one has a package of type **Lifetime** (`$rc_lifetime`) with both products.
   - The Play product is marked **non-consumable**; a consumed purchase can't be restored.
   - Restoring transfers the purchase to the new app user ID (the default).
   - Accept the data processing agreement.
4. **API**: in RevenueCat create a secret API key (**v1**). Generate the webhook secret with `openssl rand -hex 32`. In Coolify set both variables (runtime only) and **Restart**. Only one of them stops the API start.
5. **Webhook**: in RevenueCat add `https://<api>/webhooks/revenuecat` with the *Authorization header* set to exactly `REVENUECAT_WEBHOOK_AUTHORIZATION`. Staging and production each get their own webhook; each API ignores users it does not have.
6. **App**: put the public SDK keys in the build's env file (`EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`), then build. A build without them shows the trial but sells nothing.

**Order**: setting the API variables locks premium features at once, for every app version. Do it only when the released build has the SDK keys and the store products are approved.

### Check

- RevenueCat's *Send test event* answers 200. 401 = the header differs.
- `GET /flags` answers `"premium": true`.
- With a sandbox (iOS) and a license tester (Android) account: start the trial, buy, delete and reinstall the app, restore, and refund in the store. After the refund, access goes away once RevenueCat sends the event.

### When something fails

- Failures are in Sentry under `job: premium` with the HTTP status: 401/403 = a wrong key. Access already given stays. RevenueCat retries failed webhooks.
- Someone paid and has no access: they open *Profil → Tabwick Premium → Przywróć zakup*. If that doesn't help, grant premium in the admin panel (*Premium*).
- To turn premium off and make every feature free, remove both variables and **Restart**. Purchases are kept.

## Feedback

Admins turn users' feedback into GitHub issues from the admin panel. The API needs a token for that; without it they can only read and dismiss feedback.

1. On GitHub: *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*. **Repository access**: *Only select repositories* → `split-pay`. **Permissions → Repository → Issues**: *Read and write*, nothing else. Issues are created as the token's owner.
2. In Coolify, set `GITHUB_ISSUES_TOKEN` on the API application (runtime only) and **Restart**. `GITHUB_ISSUES_REPOSITORY` (`owner/name`) is optional, default `michalstaniecko/split-pay`. With a token on staging, feedback sent from the staging panel makes real issues there too.
3. Check: the admin panel no longer says that sending to GitHub is off, and the API log has no `[feedback] GITHUB_ISSUES_TOKEN not set` at start.

Failures are in Sentry under `job: feedback-issue` with the HTTP status: 401 = the token is wrong or expired, 403 = it lacks *Issues: write*, 404 = it has no access to the repository, 410 = issues are turned off there. The feedback stays open, so it can be sent again. To rotate, generate a new token, replace it in Coolify, **Restart**, then delete the old one.

## Push notifications

The API sends pushes through the Expo push service, which forwards them to APNs (iOS) and FCM (Android). The APNs and FCM keys live only in Expo, never in the repo or Coolify.

### Setup

| Piece | Where it comes from | Where it lives |
|---|---|---|
| Expo project `@michal.staniecko/tabwick` | `eas init` (2026-12-15) | `extra.eas.projectId` and `owner` in `apps/mobile/app.json`. Without the project id the app requests no push token and logs `[push] no Expo project id` |
| APNs key (`.p8`, Sandbox & Production, topic `app.tabwick`) | Apple Developer → *Keys*. The App ID `app.tabwick` has the *Push Notifications* capability | Uploaded at account level (expo.dev → *Account → Android & iOS credentials → Apple Push Keys*) **and assigned to the app** (see below): *Credentials → iOS → app.tabwick → Push Key* must show it |
| `google-services.json` (Firebase project `tabwick`, Android app `app.tabwick`) | Firebase console → *Project settings → Your apps* | `apps/mobile/google-services.json`, `android.googleServicesFile` in `app.json`. Not secret: it only identifies the Firebase project |
| FCM V1 service account key (JSON, secret) | Firebase console → *Project settings → Service accounts → Generate new private key* | expo.dev → *Credentials → Android → app.tabwick → FCM V1 service account key* (or `eas credentials -p android` → *Manage your Google Service Account Key for Push Notifications (FCM V1)*). Upload it as **FCM V1**, not as the legacy FCM server key: a key in the legacy slot makes every Android send fail with `InvalidCredentials: Unable to retrieve the FCM server key for the recipient's app`. Delete the downloaded file afterwards |

API environment variables (runtime, on the API resource; **Restart** after a change):

| Variable | Value |
|---|---|
| `PUSH_SENDER` | `expo` sends through Expo. Unset or anything else = pushes are only logged |
| `EXPO_ACCESS_TOKEN` | **Required.** *Enhanced push security* is on in `@michal.staniecko/tabwick` (*Settings → Push notifications*), so every request needs an Expo access token. Missing or wrong: Expo answers 401 `UNAUTHORIZED Insufficient permissions` |

The project id and `google-services.json` are compiled into the app: a build made before they were added never registers for pushes.

### Check that pushes arrive

1. Two accounts on two phones (a build with the project id) in one group; allow notifications on the first.
2. Token registered: in the Postgres resource's **Terminal**, `psql -U postgres -d splitpay_production -c "select platform, locale, left(token, 30) from push_tokens;"` shows `ExponentPushToken[…]`. No row = an app-side problem (project id, permission).
3. Add an expense on the second phone; the first, with the app in the background, gets a notification.
4. Channel only: paste the token into [expo.dev/notifications](https://expo.dev/notifications) and send a test.
5. Failures are reported to Sentry with `job: push` (see *Where failures show up*). `InvalidCredentials` = the APNs or FCM key in Expo.

Timing: a push goes out 30 s after the last change of a burst (at most 2 min after its first), plus up to 10 s job interval. Wait ~2.5 min before concluding a push did not arrive.

iOS Simulator: a dev build there gets a sandbox APNs token, but Expo sends to production APNs → receipt `DeveloperError` / `BadDeviceToken`. Test delivery on a physical device. `xcrun simctl push booted app.tabwick <file.apns>` tests only how the app displays a notification.

### Manual send through Expo

With an access token in the clipboard (never paste it into the terminal or a chat):

```sh
curl -s https://exp.host/--/api/v2/push/send -H "authorization: Bearer $(pbpaste)" \
  -H 'content-type: application/json' -d '{"to":"ExponentPushToken[…]","title":"Test","body":"Test"}'
# → {"data":{"status":"ok","id":"<ticket id>"}}; after a few seconds to 15 min:
curl -s https://exp.host/--/api/v2/push/getReceipts -H "authorization: Bearer $(pbpaste)" \
  -H 'content-type: application/json' -d '{"ids":["<ticket id>"]}'
```

A ticket `ok` only means Expo accepted the message; the receipt holds what APNs/FCM answered (empty `data` = not ready yet).

### Assign the APNs key to the app

A push key uploaded at account level is used only by the apps it is assigned to. Symptom without it: receipt `InvalidCredentials: Could not find APNs credentials for app.tabwick`.

1. The repo has no `eas.json` (local builds, ADR-0015): create a temporary `apps/mobile/eas.json` with `{"cli":{"appVersionSource":"local"},"build":{"production":{}}}`.
2. In `apps/mobile`: `eas credentials` → *iOS* → `production` → *Push Notifications: Manage your Apple Push Notifications Key* → *Use an existing push key* → pick the key.
3. Delete `apps/mobile/eas.json`.

### Where failures show up

The push job reports to Sentry (tag `job: push`) and the API log (`[push] …`):

- A failed request to Expo (401, 5xx, network): the thrown error, every run until fixed.
- Ticket errors (Expo refused a message): `Expo push ticket error <code> ×<count>: <message>`, one report per error kind per run. `DeviceNotRegistered` is not reported; the token is deleted.
- Receipt errors (APNs/FCM refused it): `Expo push receipt error <code>[/<APNs or FCM reason>] ×<count>: …`, same aggregation; Sentry groups them into one issue per kind. Receipts are checked 15 min after sending; `DeviceNotRegistered` deletes the token.

Messages carry no push tokens or user ids. Ticket ids waiting for their receipt are kept only in memory (at most 10 000): a restart or deploy skips the receipt check of pushes sent in the last 15 min.

## Sentry

- Organization `ihumbakwebsite`, **EU data storage** (`de.sentry.io`). It can't be moved.
- Projects: `split-pay-api` (platform `node-hono`) and `split-pay-mobile` (`react-native`).
- Privacy:
  - The organization *and* both projects have **Require Data Scrubber**, **Require Using Default Scrubbers** and **Prevent Storing of IP Addresses** on.
  - On top of that, the SDKs collect no personal data and every event goes through the shared scrubber (`packages/shared`, #64).
  - Native mobile crashes skip the JS scrubber, which is why the server-side settings matter.
- DSNs: **Project settings → Client Keys (DSN)**. They must contain `.de.`. The API uses `SENTRY_DSN` and `SENTRY_ENVIRONMENT`. The app uses `EXPO_PUBLIC_SENTRY_DSN` and `EXPO_PUBLIC_SENTRY_ENVIRONMENT`, set at build time. Each DSN ends in its project's id: check that the app's DSN ends in the id of `split-pay-mobile`, not `split-pay-api` (`sentry api /projects/ihumbakwebsite/split-pay-mobile/` shows it). A mobile DSN pointing at the API project sends app events to `split-pay-api` (SDK `sentry.javascript.react-native`), and `split-pay-mobile` stays empty.
- Render and effect errors reach Sentry only through the root layout's `ErrorBoundary` (`apps/mobile/src/lib/error-reporting.ts`). React hands them straight to React Native, past Sentry's global handler, and the native SDK drops the resulting crash.
- Mobile source maps need `SENTRY_AUTH_TOKEN` (plus `SENTRY_ORG` and `SENTRY_PROJECT`) at build time. They're not set up yet: that comes with the first EAS builds. The API's stack traces are readable without them.
- Failed background-job runs are reported with a `job` tag (`rates`, `push`, `photo-retention`, `admin-action-retention`, `receipt-reading-retention`, `receipt-check`, `receipt-check-retention`), failed sign-in code emails with `job: otp-email`, and failed receipt readings with `job: receipt-reading`. The release is set automatically to the deployed commit (`SOURCE_COMMIT`, also served by `GET /version`, see [Deploys](#deploys)).

### Check that errors arrive

You can check this without changing code:

1. Set `FRANKFURTER_URL=https://invalid.example` on the API in Coolify and **Restart**.
2. The rate job runs on startup and fails. Within a minute, `split-pay-api` has a `TypeError: fetch failed` issue tagged `job: rates`. With the [Sentry CLI](https://cli.sentry.dev): `sentry issue list ihumbakwebsite/split-pay-api --period 1h`.
3. Remove `FRANKFURTER_URL`, **Restart**, and resolve the test issue.

Last checked: 2026-11-25 on staging.

## Secrets

| Secret | Lives in |
|---|---|
| R2 token secrets (stage, prod, backups) | Password manager. Coolify (API env for photo tokens, *Storages* for the backup token) |
| `BETTER_AUTH_SECRET` (per environment) | Password manager, Coolify |
| Database passwords (per environment) | Password manager, Coolify (`DATABASE_URL`) |
| OVHcloud AI Endpoints access key (per environment) | Password manager, Coolify (`OVH_AI_ENDPOINTS_ACCESS_TOKEN`) |
| RevenueCat secret API key and webhook authorization (per environment) | Password manager, Coolify (`REVENUECAT_SECRET_API_KEY`, `REVENUECAT_WEBHOOK_AUTHORIZATION`) |
| GitHub token for feedback issues | Password manager, Coolify (`GITHUB_ISSUES_TOKEN`) |
| ZeptoMail Send Mail token (per environment) | Password manager, Coolify (`ZEPTOMAIL_TOKEN`) |
| Sentry DSNs | Coolify (API), build environment (app). Not secret, but kept out of the repo |
| Sentry auth token (source maps) | Build environment only, when it exists |
| Coolify API token (production deploys, `deploy` permission) | macOS Keychain, service `tabwick-coolify-deploy` (see [Deploys](#deploys)). Rotate: new token in Coolify, `security add-generic-password -U -a "$USER" -s tabwick-coolify-deploy -w`, `pnpm deploy:prod --dry-run`, revoke the old token |

GitHub Actions needs none of them: CI tests run against a Postgres service and an in-memory bucket. The S3 adapter's test against a real store (`apps/api/src/storage/s3.live.test.ts`) runs by hand, against the local store from `compose.yaml` or a staging R2 bucket (instructions in the file).

## Before production

- [x] App name and domain chosen: Tabwick, `tabwick.app` (ADR-0022).
- [ ] `tabwick.app` registered, zone in Hetzner DNS.
- [ ] `api.tabwick.app` and `tabwick.app` set up as in [Production domain](#production-domain): DNS, Coolify domains and variables, `EXPO_PUBLIC_WEB_URL` in the release build environment (`apps/mobile/.env.production.local`). Apple's CDN serves the association file for `tabwick.app`.
- [ ] Universal links checked on an iPhone with a production build.
- [ ] `ANDROID_SHA256_FINGERPRINTS` on the production web app (upload key and Play app signing key) and App Links checked on a device (needs the Play Console app).
- [x] Display name, URL scheme and bundle ID in `apps/mobile/app.json` set to Tabwick / `tabwick` / `app.tabwick`.
- [x] No app, mark or company named Tabwick found in the stores or trademark registers (2026-12-05). No own trademark is filed (ADR-0022).
- [x] `production` environment in Coolify: database `splitpay_production`, the API app with production secrets, `S3_BUCKET=split-pay-prod`, `SENTRY_ENVIRONMENT=production`, `ZEPTOMAIL_TOKEN` (the API refuses to start without it, #117).
- [x] `splitpay_production` added to the backup schedule, and a restore test done (2026-12-04).
- [ ] Backup schedule switched to daily.
- [x] `ZEPTOMAIL_TOKEN` set on production and codes checked (2026-12-04).
- [ ] SPF, DKIM, DMARC and bounce records for `tabwick.app` in Hetzner DNS, verified in ZeptoMail (#32).
- [x] The API refuses to start on production without `ZEPTOMAIL_TOKEN` (#117).
- [ ] App Store Connect record for `app.tabwick` and a first production iOS build in TestFlight.
- [x] Push credentials (`PUSH_SENDER=expo`): Expo project, APNs key assigned to `app.tabwick`, FCM V1 key, `google-services.json`, `PUSH_SENDER` and `EXPO_ACCESS_TOKEN` on production; checked phone to phone on iOS and Android (2026-12-15, see [Push notifications](#push-notifications)).
- [ ] Photo uploads work on R2 (#63).
- [x] HSTS sent for `tabwick.app` and `api.tabwick.app`: `max-age=31536000`, checked 2026-12-17 (see [Security headers](#security-headers); #161, #198).
