import { randomUUID } from 'node:crypto';
import { Entry, type NewEntry } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import { entries as entriesTable } from './db/schema';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';

type Session = { cookie: string; userId: string };

describe('people across groups', () => {
  const { signIn, client } = createTestApp();

  async function groupOf(owner: Session, others: Session[], options: { name: string; baseCurrency?: string }) {
    const group = await parseResponse(
      client(owner).groups.$post({
        json: { id: randomUUID(), emoji: '🏠', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null, ...options },
      }),
    );
    const { token } = await parseResponse(client(owner).groups[':groupId'].link.$get({ param: { groupId: group.id } }));
    const memberIds = new Map([[owner.userId, group.ownerMemberId]]);
    for (const other of others) {
      const joined = await parseResponse(client(other).links[':token'].join.$post({ param: { token } }));
      memberIds.set(other.userId, joined.memberId);
    }
    const memberOf = (session: Session) => memberIds.get(session.userId)!;
    const paidFor = async (payer: Session, consumer: Session, amount: number) => {
      const entry: NewEntry = {
        kind: 'expense',
        id: randomUUID(),
        date: '2026-07-11',
        title: 'Zakupy',
        amount,
        currency: group.baseCurrency,
        rateToBase: '1',
        category: 'groceries',
        receiptPhotoId: null,
        payers: [{ memberId: memberOf(payer), amount }],
        split: { mode: 'equal', memberIds: [memberOf(consumer)] },
      };
      await parseResponse(client(payer).groups[':groupId'].entries.$post({ param: { groupId: group.id }, json: entry }));
    };
    return { id: group.id, memberOf, paidFor };
  }

  /** Kasia pays Ania 124,50 zł in the trip and 18 € in Rome; Ania pays Kasia 46,20 zł in the flat. */
  async function setup() {
    const ania = await signIn('ania@example.com');
    const kasia = await signIn('kasia@example.com');
    const flat = await groupOf(ania, [kasia], { name: 'Mieszkanie' });
    const trip = await groupOf(ania, [kasia], { name: 'Zakopane' });
    const rome = await groupOf(ania, [kasia], { name: 'Rzym', baseCurrency: 'EUR' });
    await flat.paidFor(kasia, ania, 4_620);
    await trip.paidFor(ania, kasia, 12_450);
    await rome.paidFor(ania, kasia, 1_800);
    return { ania, kasia, flat, trip, rome };
  }

  const people = (session: Session) => parseResponse(client(session).people.$get());
  const amountsWith = async (me: Session, person: Session) => {
    const found = (await people(me)).people.find((p) => p.userId === person.userId);
    return Object.fromEntries((found?.groups ?? []).map((g) => [g.name, g.amount]));
  };
  const pin = (me: Session, userId: string) => client(me).people[':userId'].pin.$put({ param: { userId } });
  const unpin = (me: Session, userId: string) => client(me).people[':userId'].pin.$delete({ param: { userId } });
  const archive = (me: Session, groupId: string) => client(me).groups[':groupId'].archive.$put({ param: { groupId } });
  const settle = (
    me: Session,
    person: Session,
    settlements: { id?: string; groupId: string; amount: number }[],
    currency = 'PLN',
  ) =>
    client(me).people[':userId'].settlements.$post({
      param: { userId: person.userId },
      json: { currency, today: '2026-07-20', settlements: settlements.map((s) => ({ id: randomUUID(), ...s })) },
    });
  const nudge = (me: Session, person: Session, currency = 'PLN') =>
    client(me).people[':userId'].nudges.$post({ param: { userId: person.userId }, json: { currency } });
  const visiblePushes = async () =>
    (await testDb.pool.query(`SELECT kind, recipient_user_id, amount, currency FROM push_queue WHERE kind <> 'sync'`)).rows;

  it('lists what is between me and each person, mirrored on their side', async () => {
    const { ania, kasia } = await setup();

    expect(await amountsWith(ania, kasia)).toEqual({ Mieszkanie: -4_620, Zakopane: 12_450, Rzym: 1_800 });
    expect(await amountsWith(kasia, ania)).toEqual({ Mieszkanie: 4_620, Zakopane: -12_450, Rzym: -1_800 });
  });

  it('never exposes an email address', async () => {
    const { ania } = await setup();
    expect(JSON.stringify(await people(ania))).not.toContain('@');
  });

  it("follows a group's simplified debts, as its balance drawer does", async () => {
    const [ania, bartek, kasia] = [await signIn('a@example.com'), await signIn('b@example.com'), await signIn('k@example.com')];
    const group = await groupOf(ania, [bartek, kasia], { name: 'Wyjazd' });
    await group.paidFor(ania, bartek, 5_000);
    await group.paidFor(bartek, kasia, 5_000);

    expect(await amountsWith(ania, bartek)).toEqual({ Wyjazd: 0 });
    expect(await amountsWith(ania, kasia)).toEqual({ Wyjazd: 5_000 });

    await parseResponse(
      client(ania).groups[':groupId'].settings.$patch({ param: { groupId: group.id }, json: { simplifyDebts: false } }),
    );
    expect(await amountsWith(ania, bartek)).toEqual({ Wyjazd: 5_000 });
    expect(await amountsWith(ania, kasia)).toEqual({ Wyjazd: 0 });
  });

  it('leaves out archived groups and strangers, and names members without an account apart', async () => {
    const { ania, kasia, trip, flat } = await setup();
    const stranger = await signIn('obcy@example.com');
    await parseResponse(
      client(ania).groups[':groupId'].members.$post({ param: { groupId: flat.id }, json: { id: randomUUID(), displayName: 'Marek' } }),
    );
    expect((await archive(kasia, trip.id)).status).toBe(200);

    expect(await amountsWith(ania, kasia)).toEqual({ Mieszkanie: -4_620, Rzym: 1_800 });
    expect((await people(ania)).withoutAccount).toEqual(['Marek']);
    expect((await people(ania)).people.map((p) => p.userId)).toEqual([kasia.userId]);
    expect(await people(stranger)).toEqual({ people: [], pinned: [], withoutAccount: [] });
  });

  it('reports a group whose entries are inconsistent as unknown, and still pins and settles the others', async () => {
    const { ania, kasia, flat, trip } = await setup();
    await testDb.db
      .update(entriesTable)
      .set({ split: { mode: 'equal', memberIds: [] } })
      .where(eq(entriesTable.groupId, flat.id));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await amountsWith(ania, kasia)).toEqual({ Mieszkanie: null, Zakopane: 12_450, Rzym: 1_800 });
    expect((await pin(ania, kasia.userId)).status).toBe(200);
    expect((await nudge(ania, kasia)).status).toBe(201);
    expect((await settle(ania, kasia, [{ groupId: trip.id, amount: 12_450 }])).status).toBe(201);
    expect(await amountsWith(ania, kasia)).toEqual({ Mieszkanie: null, Zakopane: 0, Rzym: 1_800 });
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });

  it('requires signing in', async () => {
    expect((await client().people.$get()).status).toBe(401);
  });

  describe('pinning', () => {
    it('is private, idempotent and can be undone', async () => {
      const { ania, kasia } = await setup();

      expect((await pin(ania, kasia.userId)).status).toBe(200);
      expect((await pin(ania, kasia.userId)).status).toBe(200);
      expect((await people(ania)).pinned).toEqual([kasia.userId]);
      expect((await people(kasia)).pinned).toEqual([]);

      expect((await unpin(ania, kasia.userId)).status).toBe(200);
      expect((await people(ania)).pinned).toEqual([]);
    });

    it('answers 404 for a stranger, an unknown id and myself', async () => {
      const { ania } = await setup();
      const stranger = await signIn('obcy@example.com');
      for (const id of [stranger.userId, randomUUID(), 'not-an-id', ania.userId]) {
        expect((await pin(ania, id)).status).toBe(404);
      }
    });

    it('goes away with either account', async () => {
      const { ania, kasia } = await setup();
      await pin(ania, kasia.userId);
      await pin(kasia, ania.userId);
      await parseResponse(client(kasia).me.$delete({ json: { removeName: false } }));
      expect((await testDb.pool.query('SELECT * FROM pinned_people')).rows).toEqual([]);
    });
  });

  describe('settling the whole balance', () => {
    it('records a settlement in each group of the currency and leaves the others alone', async () => {
      const { ania, kasia, flat, trip } = await setup();

      const res = await settle(ania, kasia, [
        { groupId: flat.id, amount: -4_620 },
        { groupId: trip.id, amount: 12_450 },
      ]);

      expect(res.status).toBe(201);
      const body = (await res.json()) as { entries: unknown[] };
      expect(body.entries).toEqual([
        expect.objectContaining({
          kind: 'settlement', groupId: flat.id, from: flat.memberOf(ania), to: flat.memberOf(kasia), amount: 4_620, date: '2026-07-20',
        }),
        expect.objectContaining({
          kind: 'settlement', groupId: trip.id, from: trip.memberOf(kasia), to: trip.memberOf(ania), amount: 12_450,
        }),
      ]);
      expect(await amountsWith(ania, kasia)).toEqual({ Mieszkanie: 0, Zakopane: 0, Rzym: 1_800 });
    });

    it('records nothing twice when the same request is retried', async () => {
      const { ania, kasia, flat, trip } = await setup();
      const settlements = [
        { id: randomUUID(), groupId: flat.id, amount: -4_620 },
        { id: randomUUID(), groupId: trip.id, amount: 12_450 },
      ];
      expect((await settle(ania, kasia, settlements)).status).toBe(201);
      expect((await settle(ania, kasia, settlements)).status).toBe(200);
      expect(await amountsWith(ania, kasia)).toMatchObject({ Mieszkanie: 0, Zakopane: 0 });
    });

    it('records nothing when an amount changed or a group is missing', async () => {
      const { ania, kasia, flat, trip } = await setup();
      const before = await amountsWith(ania, kasia);
      const stale = [
        [{ groupId: flat.id, amount: -4_620 }, { groupId: trip.id, amount: 12_000 }],
        [{ groupId: trip.id, amount: 12_450 }],
      ];
      for (const settlements of stale) {
        const res = await settle(ania, kasia, settlements);
        expect(res.status).toBe(409);
        expect(await res.json()).toEqual({ error: 'balance_changed' });
      }
      expect(await amountsWith(ania, kasia)).toEqual(before);
    });

    it('rolls every group back when one settlement id is already taken', async () => {
      const { ania, kasia, flat, trip } = await setup();
      const rome = await settle(ania, kasia, [{ groupId: (await people(ania)).people[0]!.groups.find((g) => g.name === 'Rzym')!.groupId, amount: 1_800 }], 'EUR');
      const taken = ((await rome.json()) as { entries: { id: string }[] }).entries[0]!.id;

      const res = await settle(ania, kasia, [
        { groupId: flat.id, amount: -4_620 },
        { id: taken, groupId: trip.id, amount: 12_450 },
      ]);

      expect(res.status).toBe(409);
      expect(await amountsWith(ania, kasia)).toMatchObject({ Mieszkanie: -4_620, Zakopane: 12_450 });
    });

    it('records it once when both people settle at the same moment', async () => {
      const { ania, kasia, flat, trip } = await setup();
      const statuses = await Promise.all([
        settle(ania, kasia, [{ groupId: flat.id, amount: -4_620 }, { groupId: trip.id, amount: 12_450 }]),
        settle(kasia, ania, [{ groupId: trip.id, amount: -12_450 }, { groupId: flat.id, amount: 4_620 }]),
      ]);
      expect(statuses.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await amountsWith(ania, kasia)).toMatchObject({ Mieszkanie: 0, Zakopane: 0 });
    });

    it('answers 404 to a stranger and leaves the balance alone', async () => {
      const { ania, kasia, flat } = await setup();
      const stranger = await signIn('obcy@example.com');
      expect((await settle(stranger, kasia, [{ groupId: flat.id, amount: 4_620 }])).status).toBe(404);
      expect(await amountsWith(ania, kasia)).toMatchObject({ Mieszkanie: -4_620 });
    });
  });

  /** App 1.0.0 knows nothing of people: it reads the settlements from the group sync, history and balances (ADR-0033). */
  describe('for an app without people', () => {
    const settledFlat = async () => {
      const { ania, kasia, flat, trip } = await setup();
      const param = { groupId: flat.id };
      const { cursor } = await parseResponse(client(kasia).groups[':groupId'].sync.$get({ param, query: {} }));
      const res = await settle(ania, kasia, [
        { groupId: flat.id, amount: -4_620 },
        { groupId: trip.id, amount: 12_450 },
      ]);
      const [settlement] = ((await res.json()) as { entries: Entry[] }).entries;
      const synced = async () => {
        const query = { since: cursor! };
        const { entries } = await parseResponse(client(kasia).groups[':groupId'].sync.$get({ param, query }));
        return entries.find((e) => e.id === settlement!.id);
      };
      return { ania, kasia, flat, param, settlement: settlement!, synced };
    };

    it('the settlements sync as ordinary entries with no extra fields', async () => {
      const { ania, kasia, flat, param, settlement, synced } = await settledFlat();
      const single = await parseResponse(
        client(kasia).groups[':groupId'].entries.$post({
          param,
          json: {
            kind: 'settlement', id: randomUUID(), date: '2026-07-20', amount: 100, currency: 'PLN', rateToBase: '1',
            from: flat.memberOf(kasia), to: flat.memberOf(ania), expenseId: null,
          },
        }),
      );

      const entry = await synced();
      expect(Entry.parse(entry)).toEqual(entry);
      expect(Object.keys(entry!).sort()).toEqual(Object.keys(single).sort());
      expect(entry).toMatchObject({ kind: 'settlement', id: settlement.id, version: 1, deletedAt: null });
    });

    it('undoing arrives as an ordinary deletion and brings the balance back', async () => {
      const { ania, kasia, param, settlement, synced } = await settledFlat();
      await parseResponse(
        client(ania).groups[':groupId'].entries[':entryId'].$delete({
          param: { ...param, entryId: settlement.id },
          query: { baseVersion: '1' },
        }),
      );

      const entry = await synced();
      expect(Entry.parse(entry)).toEqual(entry);
      expect(entry!.deletedAt).not.toBeNull();
      expect(await amountsWith(kasia, ania)).toMatchObject({ Mieszkanie: 4_620, Zakopane: 0 });
      const { rows } = await testDb.pool.query('SELECT kind FROM changes WHERE target_id = $1 ORDER BY seq', [settlement.id]);
      expect(rows.map((r) => r.kind)).toEqual(['entry.create', 'entry.delete']);
    });
  });

  describe('"Przypomnij" about the whole balance', () => {
    it('sends one push with the net amount, once a day', async () => {
      const { ania, kasia } = await setup();
      await testDb.pool.query('DELETE FROM push_queue');

      expect((await nudge(ania, kasia)).status).toBe(201);
      expect(await visiblePushes()).toEqual([
        expect.objectContaining({ kind: 'nudge', recipient_user_id: kasia.userId, currency: 'PLN' }),
      ]);
      expect(Number((await visiblePushes())[0].amount)).toBe(7_830);

      expect((await nudge(ania, kasia)).status).toBe(429);
      const trip = (await people(ania)).people[0]!.groups.find((g) => g.name === 'Zakopane')!;
      expect(trip.nextNudgeAt).not.toBeNull();
      expect((await nudge(ania, kasia, 'EUR')).status).toBe(201);
    });

    it('is refused when on balance they owe me nothing', async () => {
      const { ania, kasia } = await setup();
      expect((await nudge(kasia, ania)).status).toBe(400);
      expect((await nudge(await signIn('obcy@example.com'), ania)).status).toBe(404);
    });
  });
});
