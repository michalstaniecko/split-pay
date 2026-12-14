import { eq } from 'drizzle-orm';
import { parseResponse } from 'hono/client';
import { describe, expect, it, vi } from 'vitest';
import { createTestApp, sessionCookie } from '../test/app';
import { testDb } from '../test/db';
import { devOtpSender } from './auth';
import { verification } from './db/auth-schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('email OTP sign-in', () => {
  it('signs a new user in with the emailed code and returns their session', async () => {
    const { app, signIn } = createTestApp();

    const { cookie } = await signIn('ania@example.com');

    const res = await app.request('/api/auth/get-session', { headers: { cookie } });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { email: string; id: string } };
    expect(body.user.email).toBe('ania@example.com');
    expect(body.user.id).toMatch(UUID);
  });

  it('sends a 6-digit code to the given email', async () => {
    const { requestOtp, sentOtps } = createTestApp();

    const otp = await requestOtp('bartek@example.com');

    expect(otp).toMatch(/^\d{6}$/);
    expect(sentOtps).toEqual([{ email: 'bartek@example.com', otp, type: 'sign-in', locale: 'en' }]);
  });

  it('writes the email in the language the app asks for', async () => {
    const { app, json, sentOtps } = createTestApp();

    await app.request(
      '/api/auth/email-otp/send-verification-otp',
      json({ email: 'ania@example.com', type: 'sign-in' }, { 'accept-language': 'pl' }),
    );
    await app.request(
      '/api/auth/email-otp/send-verification-otp',
      json({ email: 'bartek@example.com', type: 'sign-in' }, { 'accept-language': 'de' }),
    );
    await new Promise((resolve) => setImmediate(resolve));

    expect(sentOtps.map((m) => [m.email, m.locale])).toEqual([
      ['ania@example.com', 'pl'],
      ['bartek@example.com', 'en'],
    ]);
  });

  it('answers 200 when delivery fails and reports the failure', async () => {
    const failure = new Error('ZeptoMail responded 500');
    const reported: unknown[] = [];
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app, json } = createTestApp({
      otpSender: { send: () => Promise.reject(failure) },
      onOtpError: (error) => reported.push(error),
    });

    const res = await app.request(
      '/api/auth/email-otp/send-verification-otp',
      json({ email: 'ania@example.com', type: 'sign-in' }),
    );
    await new Promise((resolve) => setImmediate(resolve));

    expect(res.status).toBe(200);
    expect(reported).toEqual([failure]);
    consoleError.mockRestore();
  });

  it('rejects a wrong code', async () => {
    const { app, json, requestOtp } = createTestApp();
    const otp = await requestOtp('ania@example.com');
    const wrong = otp === '000000' ? '111111' : '000000';

    const res = await app.request('/api/auth/sign-in/email-otp', json({ email: 'ania@example.com', otp: wrong }));

    expect(res.status).toBe(400);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it('signs the same user in again on a second sign-in', async () => {
    const { signIn } = createTestApp();

    const first = await signIn('ania@example.com');
    const second = await signIn('ania@example.com');

    expect(second.userId).toBe(first.userId);
  });

  it('has no password sign-up', async () => {
    const { app, json } = createTestApp();

    const res = await app.request(
      '/api/auth/sign-up/email',
      json({ email: 'ania@example.com', password: 'hunter22hunter22', name: 'Ania' }),
    );

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.headers.getSetCookie()).toEqual([]);
  });
});

describe('store reviewer account (#120)', () => {
  const REVIEW = { email: 'review@tabwick.app', otp: '024680' };
  const ADMIN = 'moderator@example.com';
  const identifier = `sign-in-otp-${REVIEW.email}`;

  async function requestReviewCode(app: ReturnType<typeof createTestApp>, email: string = REVIEW.email) {
    const res = await app.app.request('/api/auth/email-otp/send-verification-otp', app.json({ email, type: 'sign-in' }));
    await new Promise((resolve) => setImmediate(resolve));
    return res;
  }

  const signInWith = (app: ReturnType<typeof createTestApp>, otp: string) =>
    app.app.request('/api/auth/sign-in/email-otp', app.json({ email: REVIEW.email, otp }));

  it('stores the static code for the review email (any case) and sends no email', async () => {
    const test = createTestApp({ reviewAccount: REVIEW });

    const res = await requestReviewCode(test, 'Review@Tabwick.APP');

    expect(res.status).toBe(200);
    expect(test.sentOtps).toEqual([]);
    const rows = await testDb.db.select().from(verification).where(eq(verification.identifier, identifier));
    expect(rows.map((r) => r.value)).toEqual([`${REVIEW.otp}:0`]);
  });

  it('signs the reviewer in with the static code, creating the user on first use', async () => {
    const test = createTestApp({ reviewAccount: REVIEW });
    await requestReviewCode(test);

    const res = await signInWith(test, REVIEW.otp);

    expect(res.status).toBe(200);
    const { user } = (await res.json()) as { user: { id: string; email: string } };
    expect(user).toMatchObject({ email: REVIEW.email, id: expect.stringMatching(UUID) });
    const session = await test.app.request('/api/auth/get-session', { headers: { cookie: sessionCookie(res) } });
    expect(await session.json()).toMatchObject({ user: { id: user.id, email: REVIEW.email } });
  });

  it('still emails a random code to every other address', async () => {
    const { requestOtp, sentOtps } = createTestApp({ reviewAccount: REVIEW });

    const otp = await requestOtp('ania@example.com');

    expect(otp).toMatch(/^\d{6}$/);
    expect(sentOtps).toEqual([{ email: 'ania@example.com', otp, type: 'sign-in', locale: 'en' }]);
  });

  it('treats the review email like any other address when the feature is off', async () => {
    const test = createTestApp();

    const otp = await test.requestOtp(REVIEW.email);

    expect(test.sentOtps).toEqual([{ email: REVIEW.email, otp, type: 'sign-in', locale: 'en' }]);
    const rows = await testDb.db.select().from(verification).where(eq(verification.identifier, identifier));
    expect(rows.map((r) => r.value)).toEqual([`${otp}:0`]);
  });

  it('lets the static code expire like any code', async () => {
    const test = createTestApp({ reviewAccount: REVIEW });
    await requestReviewCode(test);
    await testDb.db
      .update(verification)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(verification.identifier, identifier));

    const res = await signInWith(test, REVIEW.otp);

    expect(res.status).toBe(400);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it('allows 3 attempts per code, then requires a new request', async () => {
    const test = createTestApp({ reviewAccount: REVIEW });
    await requestReviewCode(test);

    for (let i = 0; i < 3; i++) expect((await signInWith(test, '111111')).status).toBe(400);
    const blocked = await signInWith(test, REVIEW.otp);
    expect(blocked.status).toBe(403);
    expect(await blocked.json()).toMatchObject({ code: 'TOO_MANY_ATTEMPTS' });

    await requestReviewCode(test);
    expect((await signInWith(test, REVIEW.otp)).status).toBe(200);
  });

  it('never logs, reports or returns the code', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );
    try {
      const reported: unknown[] = [];
      const test = createTestApp({ reviewAccount: REVIEW, onOtpError: (error) => reported.push(error) });

      const sent = await requestReviewCode(test);
      const signedIn = await signInWith(test, REVIEW.otp);

      const bodies = [await sent.text(), await signedIn.text()];
      for (const body of bodies) expect(body).not.toContain(REVIEW.otp);
      const logged = spies.flatMap((spy) => spy.mock.calls.flat().map(String));
      for (const line of logged) expect(line).not.toContain(REVIEW.otp);
      expect(reported).toEqual([]);
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });

  it('keeps blocking: a blocked review account gets ACCOUNT_BLOCKED after signing in', async () => {
    const test = createTestApp({ reviewAccount: REVIEW, adminEmails: [ADMIN] });
    await requestReviewCode(test);
    const first = await signInWith(test, REVIEW.otp);
    const { user } = (await first.json()) as { user: { id: string } };
    const admin = await test.signIn(ADMIN);
    await parseResponse(
      test.client(admin).admin.users[':userId'].block.$post({ param: { userId: user.id }, json: { reason: 'abuse' } }),
    );

    await requestReviewCode(test);
    const again = await signInWith(test, REVIEW.otp);
    expect(again.status).toBe(200);
    const groups = await test.client({ cookie: sessionCookie(again) }).groups.$get();

    expect(groups.status).toBe(403);
    expect(await groups.json()).toEqual({ error: 'account_blocked' });
  });
});

describe('protected routes', () => {
  it('return 401 without a session', async () => {
    const { app } = createTestApp();

    const res = await app.request('/me');

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
  });

  it('return 401 with an invalid session cookie', async () => {
    const { app } = createTestApp();

    const res = await app.request('/me', { headers: { cookie: 'better-auth.session_token=forged.value' } });

    expect(res.status).toBe(401);
  });

  it('GET /me returns the signed-in user', async () => {
    const { app, signIn } = createTestApp();
    const { cookie, userId } = await signIn('ania@example.com');

    const res = await app.request('/me', { headers: { cookie } });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: userId, email: 'ania@example.com' });
  });

  it('return 401 after sign-out', async () => {
    const { app, json, signIn } = createTestApp();
    const { cookie } = await signIn('ania@example.com');

    const out = await app.request('/api/auth/sign-out', json({}, { cookie, 'expo-origin': 'tabwick://' }));
    expect(out.status).toBe(200);

    const res = await app.request('/me', { headers: { cookie } });
    expect(res.status).toBe(401);
  });
});

describe('requests from the mobile app', () => {
  it('are trusted from the app scheme (expo-origin header set by expoClient)', async () => {
    const { app, json, signIn } = createTestApp();
    const { cookie } = await signIn('ania@example.com');

    const res = await app.request('/api/auth/sign-out', json({}, { cookie, 'expo-origin': 'tabwick://' }));

    expect(res.status).toBe(200);
  });

  it('are rejected from an untrusted origin', async () => {
    const { app, json, signIn } = createTestApp();
    const { cookie } = await signIn('ania@example.com');

    const res = await app.request('/api/auth/sign-out', json({}, { cookie, origin: 'https://evil.example' }));

    expect(res.status).toBe(403);
  });
});

describe('requests from the admin panel on the web (ADR-0028)', () => {
  const WEB = 'http://localhost:8081';
  const ADMIN = 'moderator@example.com';
  const web = () => createTestApp({ webOrigins: [WEB], adminEmails: [ADMIN] });

  async function requestCode(test: ReturnType<typeof createTestApp>, email: string, origin?: string) {
    const res = await test.app.request(
      '/api/auth/email-otp/send-verification-otp',
      test.json({ email, type: 'sign-in' }, origin ? { origin } : {}),
    );
    await new Promise((resolve) => setImmediate(resolve));
    return res;
  }

  it('signs an admin in from the trusted web origin', async () => {
    const test = web();
    const sent = await requestCode(test, ADMIN, WEB);
    expect(sent.status).toBe(200);
    const otp = test.sentOtps.find((m) => m.email === ADMIN)?.otp;
    expect(otp).toMatch(/^\d{6}$/);

    const res = await test.app.request('/api/auth/sign-in/email-otp', test.json({ email: ADMIN, otp }, { origin: WEB }));

    expect(res.status).toBe(200);
    const cookie = sessionCookie(res);
    const me = await test.app.request('/me', { headers: { cookie, origin: WEB } });
    expect(((await me.json()) as { isAdmin: boolean }).isAdmin).toBe(true);
  });

  it('rejects an untrusted browser origin', async () => {
    const test = web();
    const { cookie } = await test.signIn(ADMIN);
    const sentBefore = test.sentOtps.length;

    const code = await requestCode(test, ADMIN, 'https://evil.example');
    const session = await test.app.request(
      '/api/auth/sign-out',
      test.json({}, { cookie, origin: 'https://evil.example' }),
    );

    expect(code.status).toBe(403);
    expect(test.sentOtps.length).toBe(sentBefore);
    expect(session.status).toBe(403);
  });

  it('sends no code to a non-admin from the web origin, with the same response', async () => {
    const test = web();

    const fromWeb = await requestCode(test, 'ania@example.com', WEB);
    const fromWebAdmin = await requestCode(test, ADMIN, WEB);

    expect(fromWeb.status).toBe(200);
    expect(await fromWeb.json()).toEqual(await fromWebAdmin.json());
    expect(test.sentOtps.map((m) => m.email)).toEqual([ADMIN]);
  });

  it('rejects a non-admin web sign-in with a code requested from the app, like a wrong code (#168)', async () => {
    const test = web();
    await requestCode(test, 'ania@example.com');
    const otp = test.sentOtps.find((m) => m.email === 'ania@example.com')?.otp;
    expect(otp).toMatch(/^\d{6}$/);

    const res = await test.app.request(
      '/api/auth/sign-in/email-otp',
      test.json({ email: 'Ania@Example.com', otp }, { origin: WEB }),
    );
    const wrong = otp === '000000' ? '111111' : '000000';
    const wrongForAdmin = await test.app.request(
      '/api/auth/sign-in/email-otp',
      test.json({ email: ADMIN, otp: wrong }, { origin: WEB }),
    );

    expect(res.status).toBe(400);
    expect(res.headers.getSetCookie()).toEqual([]);
    expect(wrongForAdmin.status).toBe(400);
    expect(await res.json()).toEqual(await wrongForAdmin.json());

    // The code is untouched: the app can still use it.
    const fromApp = await test.app.request(
      '/api/auth/sign-in/email-otp',
      test.json({ email: 'ania@example.com', otp }, { 'expo-origin': 'tabwick://' }),
    );
    expect(fromApp.status).toBe(200);
  });

  it('still sends codes to everyone from the app (no Origin)', async () => {
    const test = web();

    const res = await requestCode(test, 'ania@example.com');

    expect(res.status).toBe(200);
    expect(test.sentOtps.map((m) => m.email)).toEqual(['ania@example.com']);
  });
});

describe('devOtpSender', () => {
  it('writes the code to the log', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await devOtpSender.send({ email: 'ania@example.com', otp: '123456', type: 'sign-in', locale: 'en' });

    expect(log).toHaveBeenCalledWith(expect.stringContaining('ania@example.com'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('123456'));
    log.mockRestore();
  });
});
