# Website and group links on the main domain

`rimbli.app` serves both the website and group links (`rimbli.app/g/<token>`), with no `app.` subdomain. The website (landing page and legal pages, in PL and EN) is a separate static site built with Astro (`apps/website`). Its Caddy is the public entry point for `rimbli.app` and forwards an allowlist of paths to the Expo web export (the group preview), which has no public domain of its own: `/g/*`, `/_expo/*`, `/assets/*`, `/favicon.ico` and the universal link / App Link association files. Every other path belongs to the website, so the app's other routes (`/sign-in`, `(app)`) cannot be reached on the web. Unknown paths get the website's 404 page, not redirects. Inside the SPA, a web-only guard in the root layout sends any route other than `g/*` to `/` with a full page load. (The domain was `kwitz.app` until [ADR-0026](./0026-app-name-rimbli-and-domain-rimbli-app.md); the layout is unchanged.)

There is no sign-in on the web: the web is the group preview, a landing page and legal pages. The landing and legal pages must be crawlable, but the Expo app is a SPA (`web.output: "single"`) because Unistyles needs extra SSR setup for static rendering. A separate static site keeps SEO out of the app entirely.

This replaces the `app.kwitz.app` row in ADR-0022. Nothing had been shared from it yet, so no group links break.

## Considered Options

- **`app.kwitz.app` for the preview, `kwitz.app` for the website** (the ADR-0022 plan): rejected. "app" twice in one address reads oddly, and the link gets longer for nothing.
- **Another subdomain** (`go.`, `join.`, `link.`, `web.`): rejected. The shortest link on the brand domain looks most trustworthy when it arrives in a group chat. `join.` is also misleading for a read-only preview.
- **Static or hybrid Expo Router output**: rejected. It needs Unistyles SSR work, and the landing page would be tied to app releases.
- **Static HTML served by the SPA's Caddy next to `index.html`**: rejected. Writing the layout by hand for every language and page, with no i18n or Markdown support, costs more than a small Astro site.
- **Next.js or 11ty for the website**: rejected. Next.js is too heavy for a few static pages. 11ty has weaker TypeScript and i18n support than Astro.

## Consequences

- Group links, `EXPO_PUBLIC_WEB_URL`, the API's `WEB_URL` and the app's associated domains use `https://rimbli.app`. Staging keeps `https://app-stage.splitpay.on.ihumbak.website` in the same layout: the website now answers on that host and forwards group links to the web app, so staging links and the staging builds' associated domain stay valid. Production native builds must be built with `rimbli.app` as the associated host.
- The association files limit universal links / App Links to `/g/*`, so the website on the same host still opens in the browser.
- Any new path the SPA needs to serve publicly must be added to the website's allowlist.
- Two Coolify services per environment (website and SPA), with the website forwarding to the SPA over the internal network. The SPA's Caddy keeps the link-preview crawler rule (`/og/<token>`) and writes the association files.
- Language URLs: English at the root (`/`, `/privacy`, `/terms`), Polish under `/pl/` with English slugs, linked with `hreflang` and no Accept-Language redirect. The app links to the version in the app's language.
