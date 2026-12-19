import { type ClientVersion, clientVersionOf, type MinSupported, requiresUpdate } from '@split-pay/shared';
import { createMiddleware } from 'hono/factory';

/** Context variable set by `readClientVersion`. */
export type ClientVersionEnv = { Variables: { clientVersion: ClientVersion } };

/**
 * Parses `X-App-Platform` + `X-App-Version` once per request into
 * `c.get('clientVersion')` (ADR-0033). Only both headers, valid, name an app
 * build. Anything else counts as the current version: missing headers (the web
 * export, scripts), and also a malformed or half-sent pair. Failing open is
 * deliberate: every shipped build sends a valid pair, so a malformed one is a
 * bug or not the app, and a parsing mistake here must not lock out every version.
 */
export const readClientVersion = createMiddleware<ClientVersionEnv>(async (c, next) => {
  c.set('clientVersion', clientVersionOf(c.req.header('x-app-platform'), c.req.header('x-app-version')));
  await next();
});

/** What an app below `minSupported` still reaches: it reads them to learn it must update. */
const ROUTES_OPEN_TO_EVERY_VERSION = new Set(['/app-config', '/flags', '/version']);

/**
 * Answers `426 { code: 'APP_UPDATE_REQUIRED' }` to a store build older than
 * `minSupported` for its platform, on every route except `/app-config`,
 * `/flags` and `/version`. Runs after `readClientVersion`.
 */
export const createRequireSupportedVersion = (minSupported: MinSupported) =>
  createMiddleware<ClientVersionEnv>(async (c, next) => {
    if (!ROUTES_OPEN_TO_EVERY_VERSION.has(c.req.path) && requiresUpdate(c.get('clientVersion'), minSupported)) {
      return c.json({ code: 'APP_UPDATE_REQUIRED' as const }, 426);
    }
    await next();
  });
