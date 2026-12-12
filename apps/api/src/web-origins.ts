/**
 * A comma-separated list of URLs reduced to origins (no path, no trailing slash),
 * e.g. `https://tabwick.app/` → `https://tabwick.app`. Unset or empty = none.
 * Throws on an entry that is not a URL.
 */
export const webOriginsFromEnv = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter((url) => url.length > 0)
    .map((url) => new URL(url).origin);

export interface WebAuthOrigins {
  /**
   * Browser origins of the web app allowed to sign in to the admin panel (ADR-0028):
   * Better Auth trusts them, they get credentialed CORS and pass `requireTrustedOrigin`.
   */
  origins: string[];
  /** Startup warnings to log (fallback to `WEB_URL`, `http:` origins in production). */
  warnings: string[];
}

/**
 * The auth / CORS / trusted-origin allowlist (#169), configured separately from the
 * link-preview target `WEB_URL`, so an origin added for link previews is never trusted
 * for sign-in by accident.
 *
 * - `WEB_AUTH_ORIGINS` set: its origins (comma-separated). Set but empty = no web sign-in.
 * - `WEB_AUTH_ORIGINS` unset: falls back to `WEB_URL`'s origins with a warning, so a
 *   deploy that predates the variable keeps the admin panel working. Both unset = none.
 * - In production (`SENTRY_ENVIRONMENT=production`), each `http:` origin gets a warning.
 *
 * Throws (naming the variable, not the value) on an entry that is not a URL.
 */
export function webAuthOriginsFromEnv(env: Record<string, string | undefined>): WebAuthOrigins {
  const explicit = env.WEB_AUTH_ORIGINS !== undefined;
  const variable = explicit ? 'WEB_AUTH_ORIGINS' : 'WEB_URL';
  let origins: string[];
  try {
    origins = webOriginsFromEnv(explicit ? env.WEB_AUTH_ORIGINS : env.WEB_URL);
  } catch {
    throw new Error(`${variable} is not a valid URL`);
  }
  const warnings: string[] = [];
  if (!explicit && origins.length > 0) {
    warnings.push(
      '[env] WEB_AUTH_ORIGINS not set: trusting WEB_URL for web sign-in (deprecated fallback, #169). Set WEB_AUTH_ORIGINS to the web app origin',
    );
  }
  if (env.SENTRY_ENVIRONMENT === 'production') {
    for (const origin of origins.filter((o) => o.startsWith('http:'))) {
      warnings.push(`[env] ${variable} has an http: origin in production (${origin}): web sign-in should be https only`);
    }
  }
  return { origins, warnings };
}
