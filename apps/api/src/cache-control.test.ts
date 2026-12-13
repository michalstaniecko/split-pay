import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';

describe('Cache-Control on API answers (#167)', () => {
  const ADMIN = 'moderator@example.com';
  const { app, signIn } = createTestApp({ adminEmails: [ADMIN] });

  it('marks /me, /admin/* and the session as no-store', async () => {
    const { cookie } = await signIn(ADMIN);

    for (const path of ['/me', '/admin/reports', '/admin/users/blocked', '/groups', '/api/auth/get-session']) {
      const res = await app.request(path, { headers: { cookie } });
      expect(res.status, path).toBe(200);
      expect(res.headers.get('cache-control'), path).toBe('no-store');
    }
  });

  it('marks errors and unauthenticated answers as no-store too', async () => {
    const unauthorized = await app.request('/me');
    const notFound = await app.request('/no-such-route');

    expect(unauthorized.status).toBe(401);
    expect(unauthorized.headers.get('cache-control')).toBe('no-store');
    expect(notFound.headers.get('cache-control')).toBe('no-store');
  });
});
