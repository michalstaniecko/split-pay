import type { FeatureFlags, MinSupported } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { createApp } from '../src/app';
import { createAuth } from '../src/auth';
import type { ErrorReporter } from '../src/error-reporting';
import type { IssueTracker } from '../src/feedback/issue-tracker';
import type { ReadingLimits } from '../src/receipt-reading/reading-limits';
import type { PremiumSales } from '../src/premium/revenuecat';
import type { ReceiptReader } from '../src/receipt-reading/receipt-reader';
import type { SignInLimits } from '../src/sign-in-code-cap';
import { createApiClient } from '../src/client';
import type { OtpMessage, OtpSender } from '../src/otp-email/message';
import type { ReviewAccount } from '../src/review-account';
import { memoryStorage, type MemoryStorage } from '../src/storage/object-storage';
import { testDb } from './db';

export type SentOtp = OtpMessage;

/**
 * The real app wired to the test database. OTP codes are captured in `sentOtps`
 * instead of being logged; pass `otpSender` to replace that (e.g. a failing one).
 */
export function createTestApp(
  options: {
    flags?: FeatureFlags;
    webUrl?: string;
    /** Receipt reading is off when omitted (ADR-0036). */
    receiptReader?: ReceiptReader;
    /** Says that receipts are checked (ADR-0038); tests run `runReceiptChecks` themselves. */
    receiptCheck?: boolean;
    /** Feedback cannot be sent to GitHub when omitted. */
    issueTracker?: IssueTracker;
    readingLimits?: ReadingLimits;
    /** Without it there is no premium and every feature is free (ADR-0037). */
    premiumSales?: PremiumSales;
    errorReporter?: ErrorReporter;
    storage?: MemoryStorage | null;
    adminEmails?: string[];
    otpSender?: OtpSender;
    onOtpError?: (error: unknown) => void;
    reviewAccount?: ReviewAccount;
    /** Better Auth's per-IP rate limit (off in tests unless set; its counters are per process). */
    ipRateLimit?: boolean;
    /** `off` drops the per-IP limit and the per-email cap on sign-in codes. */
    signInLimits?: SignInLimits;
    /** Browser origins of the web app (ADR-0028): trusted by Better Auth and CORS. */
    webOrigins?: string[];
    /** Deployed commit served by `/version`. */
    commit?: string;
    /** The oldest supported app version per store platform; every version when omitted. */
    minSupported?: MinSupported;
  } = {},
) {
  // Photos go to an in-memory bucket (ADR-0006); `storage.objects` shows what is stored.
  // `storage: null` = photos not configured.
  const {
    storage = memoryStorage(),
    otpSender: customOtpSender,
    onOtpError,
    reviewAccount,
    ipRateLimit,
    signInLimits,
    ...appOptions
  } = options;
  const sentOtps: SentOtp[] = [];
  const otpSender: OtpSender = customOtpSender ?? {
    async send(message) {
      sentOtps.push(message);
    },
  };
  const auth = createAuth({
    db: testDb.db,
    otpSender,
    ...(onOtpError ? { onOtpError } : {}),
    ...(reviewAccount ? { reviewAccount } : {}),
    ...(ipRateLimit !== undefined ? { ipRateLimit } : {}),
    ...(signInLimits ? { signInLimits } : {}),
    ...(appOptions.webOrigins ? { webOrigins: appOptions.webOrigins } : {}),
    ...(appOptions.adminEmails ? { adminEmails: appOptions.adminEmails } : {}),
    baseURL: 'http://localhost:3000',
    secret: 'test-secret-test-secret-test-secret!!',
  });
  const app = createApp({ auth, db: testDb.db, ...(storage ? { storage } : {}), ...appOptions });

  const json = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

  /** Asks for a sign-in code and returns it as the user would read it from the email. */
  async function requestOtp(email: string): Promise<string> {
    const res = await app.request('/api/auth/email-otp/send-verification-otp', json({ email, type: 'sign-in' }));
    if (res.status !== 200) throw new Error(`send-verification-otp → ${res.status} ${await res.text()}`);
    // The sender is fired without being awaited; let it run.
    await new Promise((resolve) => setImmediate(resolve));
    const sent = sentOtps.filter((m) => m.email === email).at(-1);
    if (!sent) throw new Error(`no OTP was sent to ${email}`);
    return sent.otp;
  }

  /** Full email-OTP sign-in. Returns headers that authenticate later requests. */
  async function signIn(email = 'ania@example.com'): Promise<{ cookie: string; userId: string }> {
    const otp = await requestOtp(email);
    const res = await app.request('/api/auth/sign-in/email-otp', json({ email, otp }));
    if (res.status !== 200) throw new Error(`sign-in/email-otp → ${res.status} ${await res.text()}`);
    const body = (await res.json()) as { user: { id: string } };
    return { cookie: sessionCookie(res), userId: body.user.id };
  }

  /** The typed client (`@split-pay/api/client`) talking to this app in-process. */
  function client(session?: { cookie: string }) {
    return createApiClient('http://localhost:3000', {
      fetch: app.request,
      ...(session ? { headers: { cookie: session.cookie } } : {}),
    });
  }

  /**
   * A receipt photo the way the app uploads it (ADR-0020): an upload URL, a valid
   * JPEG put into the in-memory bucket, then completing the upload. For bad
   * objects or skipped completion, spell the steps out in the test instead.
   */
  async function uploadReceipt(session: { cookie: string }, groupId: string, entryId: string) {
    const receipts = client(session).groups[':groupId'].receipts;
    const issued = await parseResponse(
      receipts.uploads.$post({ param: { groupId }, json: { entryId, contentType: 'image/jpeg', size: 1000 } }),
    );
    storage!.put(issued.upload);
    await parseResponse(receipts.uploads[':photoId'].complete.$post({ param: { groupId, photoId: issued.photoId } }));
    return { photoId: issued.photoId, key: storage!.keyOf(issued.upload) };
  }

  return { app, auth, storage: storage as MemoryStorage, sentOtps, json, requestOtp, signIn, client, uploadReceipt };
}

/** `name=value` pairs from a response's Set-Cookie headers, ready for a `cookie` request header. */
export function sessionCookie(res: Response): string {
  const cookies = res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .filter((c): c is string => !!c && c.includes('session_token'));
  if (cookies.length === 0) throw new Error('response set no session cookie');
  return cookies.join('; ');
}
