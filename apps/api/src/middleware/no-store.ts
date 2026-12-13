import { createMiddleware } from 'hono/factory';

/**
 * API answers carry personal and moderation data (`/me`, `/admin/*`, groups),
 * so by default no browser or intermediary may keep them (#167): every
 * response gets `Cache-Control: no-store` unless its route set its own.
 */
export const noStore = createMiddleware(async (c, next) => {
  await next();
  if (!c.res.headers.has('cache-control')) c.res.headers.set('cache-control', 'no-store');
});
