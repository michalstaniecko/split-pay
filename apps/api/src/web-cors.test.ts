import { randomUUID } from 'node:crypto';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';

const WEB = 'http://localhost:8081';
const EVIL = 'https://evil.example';

const preflight = (origin: string) => ({
  method: 'OPTIONS',
  headers: { origin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' },
});

describe('CORS for the admin panel on the web (ADR-0028)', () => {
  it('allows the web origin with credentials on /admin and auth', async () => {
    const { app } = createTestApp({ webOrigins: [WEB] });

    for (const path of ['/admin/reports', '/api/auth/sign-in/email-otp', '/me']) {
      const res = await app.request(path, preflight(WEB));
      expect(res.headers.get('access-control-allow-origin'), path).toBe(WEB);
      expect(res.headers.get('access-control-allow-credentials'), path).toBe('true');
    }
  });

  it('lets the web origin read the answers themselves (session, /me)', async () => {
    const ADMIN = 'moderator@example.com';
    const { app, signIn } = createTestApp({ webOrigins: [WEB], adminEmails: [ADMIN] });
    const { cookie } = await signIn(ADMIN);

    for (const path of ['/api/auth/get-session', '/me', '/admin/reports']) {
      const res = await app.request(path, { headers: { cookie, origin: WEB } });
      expect(res.status, path).toBe(200);
      expect(res.headers.get('access-control-allow-origin'), path).toBe(WEB);
      expect(res.headers.get('access-control-allow-credentials'), path).toBe('true');
    }
  });

  it('gives an untrusted origin no CORS headers', async () => {
    const { app } = createTestApp({ webOrigins: [WEB] });

    const res = await app.request('/admin/reports', preflight(EVIL));

    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('keeps the public group view open to any origin, without credentials', async () => {
    const { app } = createTestApp({ webOrigins: [WEB] });

    const res = await app.request('/public/links/some-token', { headers: { origin: EVIL } });

    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('answers 403 to an admin mutation from an untrusted origin; without an Origin it passes', async () => {
    const ADMIN = 'moderator@example.com';
    const { app, signIn } = createTestApp({ webOrigins: [WEB], adminEmails: [ADMIN] });
    const { cookie } = await signIn(ADMIN);
    const path = '/admin/reports/00000000-0000-4000-8000-000000000000/dismiss';

    const fromEvil = await app.request(path, { method: 'POST', headers: { cookie, origin: EVIL } });
    const fromWeb = await app.request(path, { method: 'POST', headers: { cookie, origin: WEB } });
    const fromApp = await app.request(path, { method: 'POST', headers: { cookie } });

    expect(fromEvil.status).toBe(403);
    expect(await fromEvil.json()).toEqual({ error: 'forbidden' });
    expect(fromWeb.status).not.toBe(403);
    expect(fromApp.status).not.toBe(403);
  });
});

describe('CSRF: mutations from an untrusted origin (#162)', () => {
  const { app, signIn, client } = createTestApp({ webOrigins: [WEB] });

  async function myGroup() {
    const ania = await signIn('ania@example.com');
    const group = await parseResponse(
      client(ania).groups.$post({
        json: { id: randomUUID(), name: 'Mazury', emoji: '⛵', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
      }),
    );
    return { ania, groupId: group.id };
  }

  it('rejects a non-admin mutation with a foreign Origin and leaves the data alone', async () => {
    const { ania, groupId } = await myGroup();

    const res = await app.request(`/groups/${groupId}/archive`, { method: 'PUT', headers: { cookie: ania.cookie, origin: EVIL } });

    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'forbidden' });
    const group = await parseResponse(client(ania).groups[':groupId'].$get({ param: { groupId } }));
    expect(group.archivedAt).toBeNull();
  });

  it('lets the native app (no Origin) and the web origin mutate', async () => {
    const { ania, groupId } = await myGroup();

    const fromApp = await app.request(`/groups/${groupId}/archive`, { method: 'PUT', headers: { cookie: ania.cookie } });
    const fromWeb = await app.request(`/groups/${groupId}/archive`, { method: 'DELETE', headers: { cookie: ania.cookie, origin: WEB } });

    expect(fromApp.status).toBe(200);
    expect(fromWeb.status).toBe(200);
  });

  it('rejects foreign-Origin mutations on every kind of route, with or without a session', async () => {
    const { ania } = await myGroup();

    for (const [method, path] of [
      ['POST', '/links/some-token/join'],
      ['DELETE', '/me'],
      ['POST', '/quick-bills'],
    ] as const) {
      const res = await app.request(path, { method, headers: { cookie: ania.cookie, origin: EVIL } });
      expect(res.status, `${method} ${path}`).toBe(403);
    }
  });

  it('leaves reads from any origin alone', async () => {
    const { ania } = await myGroup();

    const res = await app.request('/groups', { headers: { cookie: ania.cookie, origin: EVIL } });

    expect(res.status).toBe(200);
  });

  it('leaves Better Auth routes to its own origin check, which rejects a foreign Origin', async () => {
    const { ania } = await myGroup();

    const fromEvil = await app.request('/api/auth/sign-out', { method: 'POST', headers: { cookie: ania.cookie, origin: EVIL } });
    expect(fromEvil.status).toBe(403);
    // The session survived.
    const me = await app.request('/me', { headers: { cookie: ania.cookie } });
    expect(me.status).toBe(200);
  });
});
