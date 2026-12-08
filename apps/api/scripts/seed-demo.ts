/**
 * English demo data for the store screenshots (store/README.md):
 *
 *   pnpm --filter @split-pay/api seed:demo
 *
 * WIPES every table in DATABASE_URL's `public` schema (except ECB rates), then creates the
 * user Alex Morgan <alex@example.com> and four groups through the real HTTP app (in-process,
 * same routes and validation the mobile app uses). Refuses to run unless the database name
 * contains "screenshots". Writes the ids the capture script needs to
 * store/screenshots/demo-ids.json (gitignored).
 */
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app';
import { createAuth } from '../src/auth';
import { createDb } from '../src/db/client';
import type { OtpMessage } from '../src/otp-email/message';

const url = process.env.DATABASE_URL;
if (!url || !/screenshots/.test(new URL(url).pathname)) {
  throw new Error('DATABASE_URL must point at the dedicated *screenshots* database');
}
const { db, pool } = createDb(url);

// ── Reset ────────────────────────────────────────────────────────────────────
const { rows } = await pool.query<{ t: string }>(
  `select quote_ident(table_name) as t from information_schema.tables
   where table_schema = 'public' and table_type = 'BASE TABLE' and table_name <> 'ecb_rates'`,
);
await pool.query(`truncate ${rows.map((r) => r.t).join(', ')} cascade`);

// ── App + sign-in ────────────────────────────────────────────────────────────
const sent: OtpMessage[] = [];
const auth = createAuth({
  db,
  otpSender: { send: async (m) => void sent.push(m) },
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  secret: process.env.BETTER_AUTH_SECRET!,
});
const app = createApp({ auth, db });

let cookie = '';
async function call<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await app.request(path, {
    method,
    headers: { 'content-type': 'application/json', origin: 'tabwick://', ...(cookie ? { cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (res.status >= 300) throw new Error(`${method} ${path} → ${res.status} ${await res.text()}`);
  const set = res.headers.getSetCookie().map((c) => c.split(';')[0]!).filter((c) => c.includes('session_token'));
  if (set.length) cookie = set.join('; ');
  return (await res.json()) as T;
}

const EMAIL = 'alex@example.com';
await call('POST', '/api/auth/email-otp/send-verification-otp', { email: EMAIL, type: 'sign-in' });
await new Promise((r) => setImmediate(r));
const otp = sent.at(-1)!.otp;
await call('POST', '/api/auth/sign-in/email-otp', { email: EMAIL, otp });
await call('POST', '/api/auth/update-user', { name: 'Alex Morgan' });

// ── Helpers ──────────────────────────────────────────────────────────────────
type Category = 'groceries' | 'food' | 'transport' | 'fuel' | 'accommodation' | 'alcohol' | 'entertainment' | 'other';
type Split =
  | { mode: 'equal'; memberIds: string[] }
  | { mode: 'exact'; amounts: { memberId: string; amount: number }[] }
  | { mode: 'shares'; weights: { memberId: string; weight: number }[] }
  | { mode: 'commonPlusPersonal'; commonMemberIds: string[]; personal: { memberId: string; amount: number }[] };

async function group(input: {
  name: string;
  emoji: string;
  color: string;
  baseCurrency: string;
  startDate?: string;
  endDate?: string;
  others: (string | { name: string; attendance: { from: string; to: string }[] })[];
}) {
  const id = randomUUID();
  await call('POST', '/groups', {
    id,
    name: input.name,
    emoji: input.emoji,
    color: input.color,
    baseCurrency: input.baseCurrency,
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
  });
  const detail = await call<{ members: { id: string }[] }>('GET', `/groups/${id}`);
  const m: Record<string, string> = { Alex: detail.members[0]!.id };
  for (const other of input.others) {
    const o = typeof other === 'string' ? { name: other, attendance: null } : other;
    const memberId = randomUUID();
    await call('POST', `/groups/${id}/members`, { id: memberId, displayName: o.name, attendance: o.attendance });
    m[o.name.split(' ')[0]!] = memberId;
  }
  const base = input.baseCurrency;

  const expense = async (e: {
    date: string;
    title: string;
    category: Category;
    amount: number;
    paidBy: string;
    split: Split;
    currency?: string;
    rate?: string;
  }) => {
    const entryId = randomUUID();
    await call('POST', `/groups/${id}/entries`, {
      kind: 'expense',
      id: entryId,
      date: e.date,
      amount: e.amount,
      currency: e.currency ?? base,
      rateToBase: e.rate ?? '1',
      title: e.title,
      category: e.category,
      split: e.split,
      receiptPhotoId: null,
      payers: [{ memberId: e.paidBy, amount: e.amount }],
    });
    return entryId;
  };
  const settlement = (s: { date: string; from: string; to: string; amount: number; expenseId?: string }) =>
    call('POST', `/groups/${id}/entries`, {
      kind: 'settlement',
      id: randomUUID(),
      date: s.date,
      amount: s.amount,
      currency: base,
      rateToBase: '1',
      from: s.from,
      to: s.to,
      expenseId: s.expenseId ?? null,
    });
  const equal = (...names: string[]): Split => ({ mode: 'equal', memberIds: names.map((n) => m[n]!) });
  return { id, m, expense, settlement, equal };
}

const ids: Record<string, string> = {};

// ── Lisbon Trip (EUR, trip with dates; Priya arrives a day later) ─────────────
{
  const g = await group({
    name: 'Lisbon Trip 🇵🇹',
    emoji: '✈️',
    color: '#F4511E',
    baseCurrency: 'EUR',
    startDate: '2026-11-12',
    endDate: '2026-11-16',
    others: ['Sam Carter', 'Jordan Lee', { name: 'Priya Patel', attendance: [{ from: '2026-11-13', to: '2026-11-16' }] }],
  });
  const { m, expense, settlement, equal } = g;
  ids.lisbon = g.id;
  ids.lisbonSam = m.Sam!;
  const all = equal('Alex', 'Sam', 'Jordan', 'Priya');
  const airbnb = await expense({ date: '2026-11-12', title: 'Airbnb in Alfama (4 nights)', category: 'accommodation', amount: 64000, paidBy: m.Alex!, split: all });
  ids.lisbonAirbnb = airbnb;
  await expense({ date: '2026-11-12', title: 'Taxi from the airport', category: 'transport', amount: 3850, paidBy: m.Sam!, split: equal('Alex', 'Sam', 'Jordan') });
  await expense({ date: '2026-11-12', title: 'Dinner at Time Out Market', category: 'food', amount: 11240, paidBy: m.Jordan!, split: equal('Alex', 'Sam', 'Jordan') });
  await expense({ date: '2026-11-13', title: 'Tram 28 day passes', category: 'transport', amount: 2560, paidBy: m.Priya!, split: all });
  await expense({ date: '2026-11-13', title: 'Pastéis de Belém', category: 'food', amount: 1890, paidBy: m.Sam!, split: all });
  await expense({
    date: '2026-11-13',
    title: 'Groceries at Pingo Doce',
    category: 'groceries',
    amount: 4725,
    paidBy: m.Priya!,
    split: { mode: 'shares', weights: [{ memberId: m.Alex!, weight: 1 }, { memberId: m.Sam!, weight: 1 }, { memberId: m.Jordan!, weight: 2 }, { memberId: m.Priya!, weight: 1 }] },
  });
  await expense({
    date: '2026-11-14',
    title: 'Surf lesson in Costa da Caparica',
    category: 'entertainment',
    amount: 18000,
    paidBy: m.Jordan!,
    split: { mode: 'exact', amounts: [{ memberId: m.Alex!, amount: 6000 }, { memberId: m.Sam!, amount: 6000 }, { memberId: m.Jordan!, amount: 6000 }] },
  });
  await expense({
    date: '2026-11-14',
    title: 'Sunset drinks at Park Bar',
    category: 'alcohol',
    amount: 5460,
    paidBy: m.Alex!,
    split: { mode: 'commonPlusPersonal', commonMemberIds: [m.Alex!, m.Sam!, m.Jordan!, m.Priya!], personal: [{ memberId: m.Sam!, amount: 1260 }] },
  });
  await expense({ date: '2026-11-15', title: 'Train to Sintra', category: 'transport', amount: 2200, paidBy: m.Sam!, split: all });
  await expense({ date: '2026-11-15', title: 'Pena Palace tickets', category: 'entertainment', amount: 8000, paidBy: m.Priya!, split: all });
  await expense({ date: '2026-11-15', title: 'Fado dinner in Bairro Alto', category: 'food', amount: 21600, paidBy: m.Alex!, split: all });
  await expense({ date: '2026-11-16', title: 'Farewell brunch', category: 'food', amount: 6380, paidBy: m.Jordan!, split: all });
  // Linked settlement: Sam paid back part of his Airbnb share (€160) → "partly paid back".
  await settlement({ date: '2026-11-16', from: m.Sam!, to: m.Alex!, amount: 10000, expenseId: airbnb });
}

// ── Flatmates (GBP, no dates) ────────────────────────────────────────────────
{
  const { id, m, expense, settlement, equal } = await group({
    name: 'Flatmates',
    emoji: '🏠',
    color: '#43A047',
    baseCurrency: 'GBP',
    others: ['Ben Hughes', 'Chloe Martin'],
  });
  ids.flatmates = id;
  const all = equal('Alex', 'Ben', 'Chloe');
  await expense({ date: '2026-11-01', title: 'Rent – November', category: 'accommodation', amount: 195000, paidBy: m.Alex!, split: all });
  await expense({ date: '2026-11-03', title: 'Electricity bill', category: 'other', amount: 8642, paidBy: m.Chloe!, split: all });
  await expense({ date: '2026-11-05', title: 'Broadband', category: 'other', amount: 3500, paidBy: m.Ben!, split: all });
  await expense({ date: '2026-11-09', title: 'Big Tesco shop', category: 'groceries', amount: 7318, paidBy: m.Chloe!, split: all });
  await expense({ date: '2026-11-14', title: 'Cleaning supplies', category: 'other', amount: 1895, paidBy: m.Ben!, split: all });
  await expense({ date: '2026-11-20', title: 'Council tax', category: 'other', amount: 15600, paidBy: m.Alex!, split: all });
  await expense({
    date: '2026-11-23',
    title: 'Groceries',
    category: 'groceries',
    amount: 5427,
    paidBy: m.Alex!,
    split: { mode: 'commonPlusPersonal', commonMemberIds: [m.Alex!, m.Ben!, m.Chloe!], personal: [{ memberId: m.Ben!, amount: 850 }] },
  });
  await expense({ date: '2026-12-01', title: 'Rent – December', category: 'accommodation', amount: 195000, paidBy: m.Ben!, split: all });
  await settlement({ date: '2026-12-02', from: m.Chloe!, to: m.Alex!, amount: 40000 });
  await expense({ date: '2026-12-03', title: 'Water bill', category: 'other', amount: 4260, paidBy: m.Alex!, split: all });
}

// ── Friday Dinner Club (USD) ─────────────────────────────────────────────────
{
  const { m, expense, settlement, equal } = await group({
    name: 'Friday Dinner Club',
    emoji: '🍕',
    color: '#8E24AA',
    baseCurrency: 'USD',
    others: ['Maya Chen', 'Leo Rossi', 'Nina Brooks', 'Omar Haddad'],
  });
  await expense({ date: '2026-11-06', title: 'Ramen night', category: 'food', amount: 9840, paidBy: m.Maya!, split: equal('Alex', 'Maya', 'Leo', 'Nina') });
  await expense({ date: '2026-11-13', title: 'Neapolitan pizza', category: 'food', amount: 12650, paidBy: m.Leo!, split: equal('Alex', 'Maya', 'Leo', 'Nina', 'Omar') });
  await expense({
    date: '2026-11-20',
    title: 'Korean BBQ',
    category: 'food',
    amount: 21480,
    paidBy: m.Alex!,
    split: { mode: 'exact', amounts: [{ memberId: m.Alex!, amount: 4480 }, { memberId: m.Maya!, amount: 4000 }, { memberId: m.Leo!, amount: 4500 }, { memberId: m.Nina!, amount: 3800 }, { memberId: m.Omar!, amount: 4700 }] },
  });
  await settlement({ date: '2026-11-21', from: m.Leo!, to: m.Alex!, amount: 3000 });
  await expense({ date: '2026-11-27', title: 'Wine for the potluck', category: 'alcohol', amount: 6400, paidBy: m.Nina!, split: equal('Alex', 'Maya', 'Leo', 'Nina', 'Omar') });
  await expense({
    date: '2026-12-04',
    title: 'Tapas & sangria',
    category: 'food',
    amount: 18760,
    paidBy: m.Omar!,
    split: { mode: 'commonPlusPersonal', commonMemberIds: [m.Alex!, m.Maya!, m.Leo!, m.Nina!, m.Omar!], personal: [{ memberId: m.Maya!, amount: 1800 }] },
  });
}

// ── Zermatt Ski Weekend (EUR, two CHF expenses at a frozen rate) ─────────────
{
  const { m, expense, equal } = await group({
    name: 'Zermatt Ski Weekend',
    emoji: '🎿',
    color: '#1E88E5',
    baseCurrency: 'EUR',
    startDate: '2026-11-27',
    endDate: '2026-11-29',
    others: ['Sam Carter', 'Emma Novak'],
  });
  const all = equal('Alex', 'Sam', 'Emma');
  await expense({ date: '2026-11-27', title: 'Chalet for 2 nights', category: 'accommodation', amount: 72000, paidBy: m.Emma!, split: all });
  await expense({ date: '2026-11-27', title: 'Fuel to Täsch', category: 'fuel', amount: 8400, paidBy: m.Alex!, split: all });
  await expense({ date: '2026-11-28', title: 'Lift passes', category: 'entertainment', amount: 27600, currency: 'CHF', rate: '1.0712', paidBy: m.Alex!, split: all });
  await expense({ date: '2026-11-28', title: 'Fondue dinner', category: 'food', amount: 16450, currency: 'CHF', rate: '1.0712', paidBy: m.Sam!, split: all });
}

// ── Verify ───────────────────────────────────────────────────────────────────
const list = await call<{ id: string; name: string }[]>('GET', '/groups');
for (const g of list) {
  const detail = await call<{ members: { id: string; displayName: string }[] }>('GET', `/groups/${g.id}`);
  const names = Object.fromEntries(detail.members.map((x) => [x.id, x.displayName]));
  const bal = await call<{ baseCurrency: string; balances: { memberId: string; amount: number }[] }>(
    'GET',
    `/groups/${g.id}/balances`,
  );
  const line = bal.balances.map((b) => `${names[b.memberId]} ${(b.amount / 100).toFixed(2)}`).join(', ');
  console.log(`${g.name} (${bal.baseCurrency}): ${line}`);
}
const idsFile = fileURLToPath(new URL('../../../store/screenshots/demo-ids.json', import.meta.url));
writeFileSync(idsFile, JSON.stringify(ids, null, 2) + '\n');
console.log(`ids → ${idsFile}`);
await pool.end();
