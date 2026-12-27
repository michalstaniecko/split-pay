import { randomUUID } from 'node:crypto';
import { zValidator } from '@hono/zod-validator';
import {
  amountBetween,
  countedGroups,
  defaultEntryDate,
  type Entry,
  Id,
  isRedacted,
  nextNudgeAt,
  NUDGE_INTERVAL_MS,
  personBalances,
  PersonNudge,
  PersonSettlement,
  sameAmounts,
  settleUp,
  type Transfer,
} from '@split-pay/shared';
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull } from 'drizzle-orm';
import { Hono, type MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import { entries, groups, members, nudges, photos, pinnedPeople } from '../db/schema';
import type { AuthEnv } from '../middleware/require-user';
import { notify } from '../push/enqueue';
import type { ObjectStorage } from '../storage/object-storage';
import { createEntry, toEntryDto } from './entries';
import { toSharedGroup } from './group-access';
import { readUrl } from './photos';

type GroupRow = typeof groups.$inferSelect;
type MemberRow = typeof members.$inferSelect;
/** A database handle or an open transaction. */
type Reader = Pick<Db, 'select' | 'selectDistinctOn'>;

interface ActiveGroup {
  group: GroupRow;
  me: MemberRow;
  members: MemberRow[];
  /** `null` when the settle-up can't be computed. */
  transfers: Transfer[] | null;
}

/** What is between me and a person in one active group we share. */
interface SharedGroup {
  groupId: Id;
  name: string;
  emoji: string;
  color: string;
  currency: string;
  /** Their member in the group. */
  memberId: Id;
  /** Positive = they pay me, negative = I pay them; `null` when the settle-up can't be computed. */
  amount: number | null;
}

function groupedBy<T, K>(rows: readonly T[], key: (row: T) => K): Map<K, T[]> {
  const result = new Map<K, T[]>();
  for (const row of rows) {
    const same = result.get(key(row));
    if (same) same.push(row);
    else result.set(key(row), [row]);
  }
  return result;
}

/** The ledger throws on an inconsistent entry; one such group must not take down every person and group with it. */
function transfersOrNull(groupEntries: readonly Entry[], group: GroupRow, memberIds: readonly Id[]): Transfer[] | null {
  try {
    return settleUp(groupEntries, group, memberIds).transfers;
  } catch (error) {
    console.error(`No settle-up between people in group ${group.id}`, error);
    return null;
  }
}

/** My active groups, most recent activity first, each with its settle-up. */
async function activeGroupsOf(db: Reader, userId: Id): Promise<ActiveGroup[]> {
  const rows = await db
    .select({ group: groups, me: members })
    .from(groups)
    .innerJoin(members, and(eq(members.groupId, groups.id), eq(members.userId, userId)))
    .where(isNull(groups.archivedAt))
    .orderBy(desc(groups.lastActivityAt), desc(groups.createdAt), asc(groups.id));
  if (rows.length === 0) return [];
  const groupIds = rows.map((r) => r.group.id);
  const memberRows = await db
    .select()
    .from(members)
    .where(inArray(members.groupId, groupIds))
    .orderBy(asc(members.createdAt), asc(members.id));
  const entryRows = await db
    .select()
    .from(entries)
    .where(and(inArray(entries.groupId, groupIds), isNull(entries.deletedAt)));
  const membersByGroup = groupedBy(memberRows, (m) => m.groupId);
  const entriesByGroup = groupedBy(entryRows, (e) => e.groupId);
  return rows.map(({ group, me }) => {
    const groupMembers = membersByGroup.get(group.id) ?? [];
    const transfers = transfersOrNull(
      (entriesByGroup.get(group.id) ?? []).map(toEntryDto),
      group,
      groupMembers.map((m) => m.id),
    );
    return { group, me, members: groupMembers, transfers };
  });
}

/** The active groups I share with this person; empty for a stranger, so they are answered like an unknown user. */
function sharedWith(activeGroups: readonly ActiveGroup[], personId: string): SharedGroup[] {
  return activeGroups.flatMap(({ group, me, members: groupMembers, transfers }) => {
    const person = groupMembers.find((m) => m.userId === personId);
    if (!person) return [];
    return [
      {
        groupId: group.id,
        name: group.name,
        emoji: group.emoji,
        color: group.color,
        currency: group.baseCurrency,
        memberId: person.id,
        amount: transfers && amountBetween(transfers, me.id, person.id),
      },
    ];
  });
}

const isReadableName = (name: string | null): name is string => name !== null && !isRedacted(name);

/** A person's name: from the most recently active group where nobody removed or redacted it. */
function personName(memberships: readonly MemberRow[]): string | null {
  const names = memberships.map((m) => m.displayName);
  return names.find(isReadableName) ?? names[0] ?? null;
}

/** Per member, when they can be nudged again; only those nudged in the last 24 h. */
async function nextNudges(db: Reader, memberIds: readonly Id[]): Promise<Map<Id, string>> {
  if (memberIds.length === 0) return new Map();
  const rows = await db
    .selectDistinctOn([nudges.toMemberId], { memberId: nudges.toMemberId, createdAt: nudges.createdAt })
    .from(nudges)
    .where(
      and(inArray(nudges.toMemberId, [...memberIds]), gt(nudges.createdAt, new Date(Date.now() - NUDGE_INTERVAL_MS))),
    )
    .orderBy(asc(nudges.toMemberId), desc(nudges.createdAt));
  return new Map(rows.map((r) => [r.memberId, nextNudgeAt(r.createdAt.toISOString())!]));
}

async function avatarUrls(db: Reader, storage: ObjectStorage | undefined, userIds: readonly Id[]) {
  if (!storage || userIds.length === 0) return new Map<Id, string>();
  const rows = await db
    .select({ userId: photos.uploadedBy, key: photos.objectKey })
    .from(photos)
    .where(and(inArray(photos.uploadedBy, [...userIds]), eq(photos.kind, 'avatar'), isNotNull(photos.attachedAt)));
  const urls = await Promise.all(
    rows.map(async (r): Promise<[Id, string][]> => (r.userId ? [[r.userId, await readUrl(storage, r.key)]] : [])),
  );
  return new Map(urls.flat());
}

/** Rolls the transaction back when one of a person's settlements can't be recorded. */
class SettlementRefused extends Error {}

type SettleResult =
  | { status: 'created' | 'existing'; entries: Entry[] }
  | { status: 'not_found' }
  | { status: 'balance_changed' };

/**
 * People (GLOSSARY, ADR-0035), mounted at `/people`: users I share an active
 * group with, and the balance with each across those groups. Computed with the
 * shared ledger, so every amount equals the group's own balance drawer.
 */
export const peopleRoutes = ({
  db,
  requireUser,
  storage,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  storage?: ObjectStorage | undefined;
}) => {
  /** Records one settlement per group, all or none, while the amounts are still those the user saw. */
  function settleWith(userId: Id, personId: string, input: PersonSettlement): Promise<SettleResult> {
    return db.transaction(async (tx) => {
      // Entry writes bump the group row, so locking it (in one order) serializes two people settling at once.
      await tx
        .select({ id: groups.id })
        .from(groups)
        .where(
          inArray(
            groups.id,
            input.settlements.map((s) => s.groupId),
          ),
        )
        .orderBy(asc(groups.id))
        .for('update');
      const activeGroups = await activeGroupsOf(tx, userId);
      const shared = sharedWith(activeGroups, personId);
      if (shared.length === 0) return { status: 'not_found' };

      const recorded = await tx
        .select()
        .from(entries)
        .where(
          inArray(
            entries.id,
            input.settlements.map((s) => s.id),
          ),
        );
      const isRetry =
        recorded.length === input.settlements.length &&
        recorded.every((e) => input.settlements.some((s) => s.id === e.id && s.groupId === e.groupId)) &&
        recorded.every((e) => shared.some((g) => g.groupId === e.groupId));
      if (isRetry) return { status: 'existing', entries: recorded.map(toEntryDto) };

      const current = personBalances(countedGroups(shared)).find((b) => b.currency === input.currency)?.groups ?? [];
      if (!sameAmounts(input.settlements, current)) return { status: 'balance_changed' };

      const created: Entry[] = [];
      for (const { id, groupId, amount } of input.settlements) {
        const { group, me, members: groupMembers } = activeGroups.find((g) => g.group.id === groupId)!;
        const { memberId } = shared.find((g) => g.groupId === groupId)!;
        const [from, to] = amount > 0 ? [memberId, me.id] : [me.id, memberId];
        const result = await createEntry(
          tx,
          {
            kind: 'settlement',
            id,
            date: defaultEntryDate(input.today, group),
            amount: Math.abs(amount),
            currency: group.baseCurrency,
            rateToBase: '1',
            from,
            to,
            expenseId: null,
          },
          { group: toSharedGroup(group), members: groupMembers, userId },
        );
        if (result.status !== 'created') throw new SettlementRefused(result.status);
        created.push(result.entry);
      }
      return { status: 'created', entries: created };
    });
  }

  /** Marks the person as nudged in every group they owe me in, unless one of them was nudged in the last 24 h. */
  function recordNudges(owed: readonly Pick<SharedGroup, 'groupId' | 'memberId'>[], activeGroups: readonly ActiveGroup[]) {
    return db.transaction(async (tx) => {
      const memberIds = owed.map((g) => g.memberId);
      // Serializes nudges of this person, so two at once can't both pass the limit.
      await tx
        .select({ id: members.id })
        .from(members)
        .where(inArray(members.id, memberIds))
        .orderBy(asc(members.id))
        .for('update');
      const latest = [...(await nextNudges(tx, memberIds)).values()].sort().at(-1);
      if (latest) return { allowed: false as const, nextNudgeAt: latest };
      const now = new Date();
      await tx.insert(nudges).values(
        owed.map((g) => ({
          id: randomUUID(),
          groupId: g.groupId,
          fromMemberId: activeGroups.find((a) => a.group.id === g.groupId)!.me.id,
          toMemberId: g.memberId,
          createdAt: now,
        })),
      );
      return { allowed: true as const, nextNudgeAt: nextNudgeAt(now.toISOString())! };
    });
  }

  return (
    new Hono<AuthEnv>()
      .use(requireUser)
      /**
       * Everyone with an account I share an active group with, and which of them
       * I pinned (in pinning order). `withoutAccount`: names of members who can't
       * be pinned, because nothing tells whether two groups mean the same person.
       */
      .get('/', async (c) => {
        const userId = c.get('user').id;
        const activeGroups = await activeGroupsOf(db, userId);
        const others = activeGroups.flatMap((g) => g.members.filter((m) => m.userId !== userId));
        const memberships = groupedBy(
          others.filter((m) => m.userId !== null),
          (m) => m.userId!,
        );
        const personIds = [...memberships.keys()];
        const [pins, nudgedUntil, avatars] = await Promise.all([
          db
            .select({ userId: pinnedPeople.pinnedUserId })
            .from(pinnedPeople)
            .where(eq(pinnedPeople.userId, userId))
            .orderBy(asc(pinnedPeople.createdAt), asc(pinnedPeople.pinnedUserId)),
          nextNudges(db, [...memberships.values()].flat().map((m) => m.id)),
          avatarUrls(db, storage, personIds),
        ]);
        const people = personIds.map((personId) => ({
          userId: personId,
          displayName: personName(memberships.get(personId)!),
          avatarUrl: avatars.get(personId) ?? null,
          groups: sharedWith(activeGroups, personId).map((g) => ({
            ...g,
            nextNudgeAt: nudgedUntil.get(g.memberId) ?? null,
          })),
        }));
        const withoutAccount = others.filter((m) => m.userId === null).map((m) => m.displayName).filter(isReadableName);
        return c.json(
          {
            people,
            pinned: pins.map((p) => p.userId).filter((id) => memberships.has(id)),
            withoutAccount: [...new Set(withoutAccount)],
          },
          200,
        );
      })
      /** Pins a person I share an active group with (404 for anyone else); idempotent. */
      .put('/:userId/pin', async (c) => {
        const userId = c.get('user').id;
        const personId = c.req.param('userId');
        const known = personId !== userId && sharedWith(await activeGroupsOf(db, userId), personId).length > 0;
        if (!known) return c.json({ error: 'not_found' as const }, 404);
        await db.insert(pinnedPeople).values({ userId, pinnedUserId: personId }).onConflictDoNothing();
        return c.json({ pinned: true as const }, 200);
      })
      .delete('/:userId/pin', async (c) => {
        const personId = Id.safeParse(c.req.param('userId'));
        if (!personId.success) return c.json({ error: 'not_found' as const }, 404);
        await db
          .delete(pinnedPeople)
          .where(and(eq(pinnedPeople.userId, c.get('user').id), eq(pinnedPeople.pinnedUserId, personId.data)));
        return c.json({ pinned: false as const }, 200);
      })
      /**
       * Settles the whole balance in one currency: an ordinary settlement in each
       * group. 201 created; 200 the same ids again (retry); 409 `balance_changed`
       * when the amounts are no longer what the user saw.
       */
      .post('/:userId/settlements', zValidator('json', PersonSettlement), async (c) => {
        const userId = c.get('user').id;
        const personId = c.req.param('userId');
        if (personId === userId) return c.json({ error: 'not_found' as const }, 404);
        let result: SettleResult;
        try {
          result = await settleWith(userId, personId, c.req.valid('json'));
        } catch (error) {
          if (error instanceof SettlementRefused) return c.json({ error: 'conflict' as const }, 409);
          throw error;
        }
        if (result.status === 'not_found') return c.json({ error: 'not_found' as const }, 404);
        if (result.status === 'balance_changed') return c.json({ error: 'balance_changed' as const }, 409);
        if (result.status === 'existing') return c.json({ entries: result.entries }, 200);
        for (const entry of result.entries) {
          await notify(db, { groupId: entry.groupId, actorUserId: userId, event: { type: 'entryCreated', entry } });
        }
        return c.json({ entries: result.entries }, 201);
      })
      /**
       * "Przypomnij" about the balance across groups: one push with the net
       * amount, counted as a nudge in every group they owe me in. 400 when on
       * balance they owe me nothing; 429 within 24 h of a nudge in any of them.
       */
      .post('/:userId/nudges', zValidator('json', PersonNudge), async (c) => {
        const userId = c.get('user').id;
        const personId = c.req.param('userId');
        const activeGroups = await activeGroupsOf(db, userId);
        const shared = personId === userId ? [] : sharedWith(activeGroups, personId);
        if (shared.length === 0) return c.json({ error: 'not_found' as const }, 404);
        const balance = personBalances(countedGroups(shared)).find((b) => b.currency === c.req.valid('json').currency);
        if (!balance || balance.net <= 0) return c.json({ error: 'nothing_owed' as const }, 400);
        const owed = balance.groups.filter((g) => g.amount > 0).sort((a, b) => b.amount - a.amount);
        const result = await recordNudges(owed, activeGroups);
        if (!result.allowed) return c.json({ error: 'nudge_limit' as const, nextNudgeAt: result.nextNudgeAt }, 429);
        const { groupId, memberId } = owed[0]!;
        await notify(db, {
          groupId,
          actorUserId: userId,
          event: { type: 'nudge', toMemberId: memberId },
          amount: balance.net,
          currency: balance.currency,
        });
        return c.json({ nextNudgeAt: result.nextNudgeAt }, 201);
      })
  );
};
