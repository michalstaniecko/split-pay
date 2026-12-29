import { defineConfig, envField } from 'astro/config';

/**
 * The website (ADR-0024): a static site, the public entry for tabwick.app. Its
 * Caddy (docker/Caddyfile) forwards group links to the web export of
 * apps/mobile. Values below are read at build time (Docker build args).
 */
export default defineConfig({
  output: 'static',
  // Absolute URLs (canonical, hreflang, Open Graph). Staging builds pass their own host.
  site: process.env.SITE_URL || 'https://tabwick.app',
  // `privacy.astro` → `privacy.html` (served at `/privacy`), `pl/index.astro` → `pl/index.html` (`/pl/`).
  build: { format: 'preserve' },
  trailingSlash: 'ignore',
  env: {
    schema: {
      // Store listings; a store shows as coming soon while its URL is unset.
      APP_STORE_URL: envField.string({ context: 'server', access: 'public', optional: true, url: true }),
      PLAY_STORE_URL: envField.string({ context: 'server', access: 'public', optional: true, url: true }),
    },
  },
});
