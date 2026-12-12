import { createMiddleware } from 'hono/factory';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF guard for cookie-authenticated mutations from a browser (ADR-0028,
 * #162): a mutating request with an `Origin` header that is not one of the web
 * origins gets 403 `{ error: 'forbidden' }`. The native app sends no `Origin`,
 * so it passes. Applied to every API route except Better Auth's (see `app.ts`).
 */
export const createRequireTrustedOrigin = (webOrigins: readonly string[]) =>
  createMiddleware(async (c, next) => {
    const origin = c.req.header('origin');
    if (!SAFE_METHODS.has(c.req.method) && origin !== undefined && !webOrigins.includes(origin)) {
      return c.json({ error: 'forbidden' as const }, 403);
    }
    await next();
  });
