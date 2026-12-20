import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { signInCodeSends } from './db/sign-in-codes';
import { consumeSignInCode, SIGN_IN_CODE_CAP, signInLimitsFromEnv } from './sign-in-code-cap';

const SECRET = 'test-secret-test-secret-test-secret!!';
const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('sign-in codes per email (#164)', () => {
  it('sends at most 5 codes per email per hour, whatever IP asks', async () => {
    const { app, json, sentOtps } = createTestApp();
    const statuses: number[] = [];

    for (let i = 1; i <= SIGN_IN_CODE_CAP.max + 1; i++) {
      const res = await app.request(
        '/api/auth/email-otp/send-verification-otp',
        json({ email: 'ania@example.com', type: 'sign-in' }, { 'x-forwarded-for': `203.0.113.${i}` }),
      );
      statuses.push(res.status);
    }
    await flush();

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(sentOtps).toHaveLength(SIGN_IN_CODE_CAP.max);
  });

  it('keeps the last code valid when a request is refused', async () => {
    const { app, json, requestOtp } = createTestApp();
    let otp = '';
    for (let i = 0; i < SIGN_IN_CODE_CAP.max; i++) otp = await requestOtp('ania@example.com');

    const refused = await app.request(
      '/api/auth/email-otp/send-verification-otp',
      json({ email: 'ania@example.com', type: 'sign-in' }),
    );
    const signIn = await app.request('/api/auth/sign-in/email-otp', json({ email: 'ania@example.com', otp }));

    expect(refused.status).toBe(429);
    expect(signIn.status).toBe(200);
  });

  it('answers the same for an existing account, an admin and an unknown email', async () => {
    const { app, json, signIn } = createTestApp({ adminEmails: ['admin@example.com'] });
    await signIn('ania@example.com');
    await signIn('admin@example.com');
    const ask = (email: string) =>
      app.request('/api/auth/email-otp/send-verification-otp', json({ email, type: 'sign-in' }));

    const answers: [number, string][] = [];
    for (const email of ['ania@example.com', 'admin@example.com', 'nobody@example.com']) {
      // signIn above used one code each; ask until refused.
      let res = await ask(email);
      while (res.status === 200) res = await ask(email);
      answers.push([res.status, await res.text()]);
    }

    expect(answers[0]?.[0]).toBe(429);
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[2]).toEqual(answers[0]);
  });

  it('counts an email whatever its letter case', async () => {
    const { app, json } = createTestApp();
    for (let i = 0; i < SIGN_IN_CODE_CAP.max; i++) {
      await app.request('/api/auth/email-otp/send-verification-otp', json({ email: 'ania@example.com', type: 'sign-in' }));
    }

    const res = await app.request(
      '/api/auth/email-otp/send-verification-otp',
      json({ email: 'Ania@Example.COM', type: 'sign-in' }),
    );

    expect(res.status).toBe(429);
  });

  it('caps the password-reset code endpoints with the same counter', async () => {
    const { app, json } = createTestApp();
    for (let i = 0; i < SIGN_IN_CODE_CAP.max; i++) {
      await app.request('/api/auth/email-otp/send-verification-otp', json({ email: 'ania@example.com', type: 'sign-in' }));
    }

    const res = await app.request('/api/auth/email-otp/request-password-reset', json({ email: 'ania@example.com' }));

    expect(res.status).toBe(429);
  });

  it('starts a new window an hour after the first code', async () => {
    const start = new Date('2026-12-01T10:00:00Z');
    const at = (minutes: number) => new Date(start.getTime() + minutes * 60_000);
    const consume = (minutes: number) => consumeSignInCode(testDb.db, SECRET, 'ania@example.com', at(minutes));

    const allowed: boolean[] = [];
    for (const minute of [0, 10, 20, 30, 40, 50, 59]) allowed.push(await consume(minute));
    allowed.push(await consume(60));

    expect(allowed).toEqual([true, true, true, true, true, false, false, true]);
  });

  it('stores no email in clear and drops ended windows', async () => {
    const start = new Date('2026-12-01T10:00:00Z');
    await consumeSignInCode(testDb.db, SECRET, 'ania@example.com', start);
    await consumeSignInCode(testDb.db, SECRET, 'bartek@example.com', new Date(start.getTime() + 61 * 60_000));

    const rows = await testDb.db.select().from(signInCodeSends);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.emailHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(rows)).not.toContain('example.com');
  });
});

describe('per-IP rate limit (#164)', () => {
  // Better Auth keeps these counters in process memory for the whole test file: each test uses its own IPs.
  const send = (app: ReturnType<typeof createTestApp>, email: string, forwardedFor: string) =>
    app.app.request(
      '/api/auth/email-otp/send-verification-otp',
      app.json({ email, type: 'sign-in' }, { 'x-forwarded-for': forwardedFor }),
    );

  it('allows 5 code requests per IP per 10 minutes', async () => {
    const app = createTestApp({ ipRateLimit: true });
    const statuses: number[] = [];
    for (let i = 1; i <= 6; i++) statuses.push((await send(app, `user${i}@example.com`, '198.51.100.1')).status);

    const otherIp = await send(app, 'user7@example.com', '198.51.100.2');

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(otherIp.status).toBe(200);
  });

  it('keys on the hop Traefik appended, not on what the client put in X-Forwarded-For', async () => {
    const app = createTestApp({ ipRateLimit: true });
    const statuses: number[] = [];
    // A client spoofing a new address each time; Traefik appends the real one (198.51.100.3).
    for (let i = 1; i <= 6; i++) {
      statuses.push((await send(app, `user${i}@example.com`, `192.0.2.${i}, 198.51.100.3`)).status);
    }
    // Another client sending the same spoofed value is counted on its own address.
    const otherClient = await send(app, 'user7@example.com', '192.0.2.1, 198.51.100.5');

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(otherClient.status).toBe(200);
  });

  it('refuses the runbook check: spoofed password-reset requests from one client', async () => {
    const app = createTestApp({ ipRateLimit: true });
    const statuses: number[] = [];
    for (let i = 1; i <= 4; i++) {
      const res = await app.app.request(
        '/api/auth/email-otp/request-password-reset',
        app.json({ email: `ip-check-${i}@example.com` }, { 'x-forwarded-for': `192.0.2.${i}, 198.51.100.6` }),
      );
      statuses.push(res.status);
    }

    expect(statuses).toEqual([200, 200, 200, 429]);
  });

  it('allows 10 sign-in attempts per IP per 10 minutes', async () => {
    const app = createTestApp({ ipRateLimit: true });
    const statuses: number[] = [];
    for (let i = 1; i <= 11; i++) {
      const res = await app.app.request(
        '/api/auth/sign-in/email-otp',
        app.json({ email: `user${i}@example.com`, otp: '000000' }, { 'x-forwarded-for': '198.51.100.4' }),
      );
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 10).every((status) => status !== 429)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});

describe('SIGN_IN_LIMITS=off', () => {
  it('sends codes to one email from one IP past both limits', async () => {
    const { app, json, sentOtps } = createTestApp({ ipRateLimit: true, signInLimits: 'off' });
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const res = await app.request(
        '/api/auth/email-otp/send-verification-otp',
        json({ email: 'tester@example.com', type: 'sign-in' }, { 'x-forwarded-for': '198.51.100.99' }),
      );
      statuses.push(res.status);
    }
    await flush();

    expect(statuses).toEqual([200, 200, 200, 200, 200, 200, 200]);
    expect(sentOtps).toHaveLength(7);
  });

  it('reads on, off or unset, and refuses anything else', () => {
    expect(signInLimitsFromEnv({})).toBe('on');
    expect(signInLimitsFromEnv({ SIGN_IN_LIMITS: ' ' })).toBe('on');
    expect(signInLimitsFromEnv({ SIGN_IN_LIMITS: 'on' })).toBe('on');
    expect(signInLimitsFromEnv({ SIGN_IN_LIMITS: ' OFF ' })).toBe('off');
    for (const SIGN_IN_LIMITS of ['false', '0', 'no', 'disabled']) {
      expect(() => signInLimitsFromEnv({ SIGN_IN_LIMITS })).toThrow(/SIGN_IN_LIMITS/);
    }
  });
});
