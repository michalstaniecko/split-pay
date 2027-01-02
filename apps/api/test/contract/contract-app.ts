import { createTestApp } from '../app';
import { testDb } from '../db';
import type { RateDay } from '../../src/rates/source';
import { syncRates } from '../../src/rates/sync';
import type { PremiumSales } from '../../src/premium/revenuecat';
import type { ReceiptReader } from '../../src/receipt-reading/receipt-reader';
import type { ContractRequest, Exchange, Person } from './exchange';

const EMAIL_CODE = '<code from the email>';

export const emailOf = (person: Person) => `${person}@example.com`;
export const signInBody = (person: Person) => ({ email: emailOf(person), otp: EMAIL_CODE });

const RATE_DAY: RateDay = { date: '2026-07-10', perEur: { PLN: '4.3157', USD: '1.0812' } };

const receiptReader: ReceiptReader = {
  read: async (_photo, { currency }) => ({
    currency,
    total: 9_000,
    lines: [
      { text: 'PIZZA', translation: 'pizza', amount: 9_000, discount: -500, box: { x: 0.1, y: 0.2, width: 0.8, height: 0.05 }, unsure: false },
    ],
  }),
};

const premiumSales: PremiumSales = {
  provider: {
    premiumPurchaseOf: async () => ({
      reference: 'revenuecat:tabwick_premium',
      purchasedAt: new Date('2026-07-10T10:00:00Z'),
      expiresAt: null,
    }),
    forget: async () => undefined,
  },
  webhookAuthorization: 'contract-webhook-authorization-secret',
};

/** The API as an installed app reaches it: over HTTP requests, naming its version (ADR-0033). */
export async function createContractApp(appVersion: string) {
  const { app, sentOtps, storage } = createTestApp({ receiptReader, premiumSales });
  await syncRates(testDb.db, { fetchDays: async () => [RATE_DAY] }, RATE_DAY.date);
  const cookies = new Map<Person, string>();

  const emailedCode = (email: string) => sentOtps.filter((message) => message.email === email).at(-1)?.otp;

  function withEmailedCode(body: unknown): unknown {
    const signIn = body as { email?: string; otp?: string } | undefined;
    return signIn?.otp === EMAIL_CODE ? { ...signIn, otp: emailedCode(signIn.email!) } : body;
  }

  function keepSession(request: ContractRequest, response: Response) {
    const session = response.headers.getSetCookie().find((cookie) => cookie.includes('session_token'));
    const email = (request.body as { email?: string } | undefined)?.email;
    if (session && email) cookies.set(email.split('@')[0] as Person, session.split(';')[0]!);
  }

  /** What the phone does with a presigned upload before it completes it. */
  function uploadPhoto(body: unknown) {
    const upload = (body as { upload?: Parameters<typeof storage.put>[0] } | null)?.upload;
    if (upload) storage.put(upload);
  }

  return {
    routes: app.routes,
    async send(request: ContractRequest): Promise<Exchange['response']> {
      const cookie = request.as && cookies.get(request.as);
      const response = await app.request(request.path, {
        method: request.method,
        headers: {
          // The app is not a browser: Better Auth reads its origin from this header.
          'expo-origin': 'tabwick://',
          'x-app-platform': 'ios',
          'x-app-version': appVersion,
          ...(cookie ? { cookie } : {}),
          ...(request.body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(request.body === undefined ? {} : { body: JSON.stringify(withEmailedCode(request.body)) }),
      });
      keepSession(request, response);
      const text = await response.text();
      const body: unknown = text === '' ? null : JSON.parse(text);
      uploadPhoto(body);
      // Codes are emailed without the response waiting for it.
      await new Promise((resolve) => setImmediate(resolve));
      return { status: response.status, body };
    },
  };
}
