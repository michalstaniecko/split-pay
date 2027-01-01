# Admin panel on the web

> Partly supersedes [ADR-0024](./0024-website-and-group-links-on-the-main-domain.md): there is sign-in on the web, for the admin panel only.

Admins can moderate from a browser at `https://tabwick.app/admin` (locally `http://localhost:8081/admin` with `expo start --web`). The web export of `apps/mobile` serves the group preview (`/g/*`) **plus** the admin panel and what it needs: `/sign-in` (the existing email OTP screen, without "Kontynuuj bez konta") and `/blocked` ("Konto zablokowane" with sign-out only; account deletion stays in the app). The website's Caddy forwards these three paths to the SPA with `X-Robots-Tag: noindex, nofollow`; every other app route still goes to the website. Signed in on the web, home is `/admin`, not the inbox. A signed-in non-admin sees only "Panel administratora jest dostępny tylko dla administratorów" with sign-out and "Pobierz aplikację"; the API's `requireAdmin` stays the real gate.

The web's `(app)` layout (`_layout.web.tsx`) declares only the admin screen and runs none of the app's native-only code: no inbox anchor, offline sync, push, pending joins or local databases. Confirmations go through `confirmAction` (`window.confirm` on the web), since `Alert.alert` does nothing on react-native-web.

**Sections.** The panel shows one section at a time (reports, feedback, blocked accounts, ad-free accounts, in-app notices, AI usage, action log), picked from a menu: a sidebar in a wide window, a list on a phone. The open section is a query parameter (`/admin?section=log&account=<id>`), not a path, so both Caddy allowlists and `isWebRoute` keep the single path `/admin`. URLs carry account ids, never emails.

**Session.** The web session is Better Auth's own HttpOnly cookie on the API host (SameSite=Lax, Secure on https), sent with `credentials: 'include'`. Each web/API pair is same-site (`tabwick.app` / `api.tabwick.app`, the staging pair, `localhost:8081` / `localhost:3000`), so a Lax cookie is sent on the API calls. No tokens in `localStorage`, no cookies shared across subdomains.

**API.** The web origins come from `WEB_AUTH_ORIGINS` (comma-separated, reduced to origins; before #169 they came from `WEB_URL`, which is now only the link-preview target and the fallback when `WEB_AUTH_ORIGINS` is unset). They are Better Auth `trustedOrigins` and get credentialed CORS on `/api/auth/*` and `/admin/*`, and read-only (`GET`/`HEAD`) credentialed CORS on `/me` (#196); any other origin gets no CORS headers. Mutating requests with an `Origin` header that is not a web origin get 403 on every API route (`/admin/*` at first, all routes since #162); the native app sends none. Better Auth's `/api/auth/*` is left to its own origin check against its `trustedOrigins`. Empty `WEB_AUTH_ORIGINS` = no sign-in on the web.

**Admin-only sign-in.** From a web origin, an email not in `ADMIN_EMAILS` can neither get nor use a sign-in code. A code requested from a web origin for a non-admin is not sent, and the response is identical to a sent one. A code requested elsewhere (the app, or any client that sends no `Origin`) is rejected at `/sign-in/email-otp` from a web origin with Better Auth's wrong-code error, and the code is left untouched (#168). Neither response reveals who is an admin. The website cannot be used to create accounts or to send OTP emails to arbitrary addresses. This narrows who gets a web session; it is not the authorization check: `requireAdmin` stays the real gate on every `/admin/*` route, and a request that is not from a web origin (no `Origin`, or a forged one outside a browser) is not limited by it.

## Considered Options

- **`admin.tabwick.app` subdomain**: rejected for now. It needs DNS and another Coolify domain for no gain: the main domain and the API are already a same-site pair.
- **A separate admin app, or SSR pages in the website**: rejected. A second implementation of the admin panel and its API client to maintain, when the Expo app already has both.
- **The whole app on the web**: rejected by [ADR-0021](./0021-local-groups-without-an-account.md) and ADR-0024: local groups and the offline cache need the device database, which the web does not have.
- **A bearer token in `localStorage`**: rejected. Any XSS could read it; an HttpOnly cookie cannot be read by script.
- **Proxying the API under the main domain** (e.g. `tabwick.app/api`): unnecessary. Each web/API pair is already same-site, so the Lax cookie is sent.

## Consequences

- `/sign-in`, `/admin` and `/blocked` are on the website's allowlist and served by the SPA; the SPA's route guard allows them next to `/g/*`.
- The API's `WEB_AUTH_ORIGINS` is a security setting: it decides which browser origin may sign in. It must be the website's https origin. It was split from `WEB_URL` (#169) so an origin added for link previews is not trusted for sign-in.
- Locally, the web app must reach the API at `localhost`, not a LAN IP: `localhost:8081` and a LAN IP are cross-site, so the cookie would not be sent.
- `(app)/_layout.web.tsx` must stay free of native-only code, and admin confirmations must use `confirmAction`.
