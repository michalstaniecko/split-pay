/**
 * Browser origins of the web app (`WEB_URL`, comma-separated), e.g.
 * `https://tabwick.app`. They may sign in to the admin panel (ADR-0028):
 * Better Auth trusts them and they get credentialed CORS. Each is reduced to
 * its origin (no path, no trailing slash). Unset or empty = no web sign-in.
 */
export const webOriginsFromEnv = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter((url) => url.length > 0)
    .map((url) => new URL(url).origin);
