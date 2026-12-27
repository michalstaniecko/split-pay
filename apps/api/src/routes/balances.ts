import { zValidator } from '@hono/zod-validator';
import { computeBalances, type Entry, GroupSettingsUpdate, type GroupSettingsSnapshot, type Id, settleUp } from '@split-pay/shared';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import type { Db } from '../db/client';
import { entries, groups, members } from '../db/schema';
import type { AuthEnv } from '../middleware/require-user';
import { memberIdOfUser, recordChange } from './change-log';
import { toEntryDto } from './entries';
import { findMyGroup } from './group-access';

/** A group in which `myMemberId` is the caller. */
interface MyMembership {
  group: Pick<typeof groups.$inferSelect, 'id' | 'baseCurrency'>;
  myMemberId: Id;
}

/**
 * The caller's balance per group in its base currency (positive = others owe
 * them), for the inbox. Groups without live entries, or whose balance cannot be
 * computed, are absent. Computed with the shared ledger, like the balance
 * drawer, so both show the same amount.
 */
export async function myBalances(db: Db, memberships: readonly MyMembership[]): Promise<Map<Id, number>> {
  if (memberships.length === 0) return new Map();
  const rows = await db
    .select()
    .from(entries)
    .where(and(inArray(entries.groupId, memberships.map((m) => m.group.id)), isNull(entries.deletedAt)));
  const entriesByGroup = new Map<Id, Entry[]>();
  for (const entry of rows.map(toEntryDto)) {
    const groupEntries = entriesByGroup.get(entry.groupId);
    if (groupEntries) groupEntries.push(entry);
    else entriesByGroup.set(entry.groupId, [entry]);
  }
  return new Map(
    memberships.flatMap(({ group, myMemberId }): [Id, number][] => {
      const groupEntries = entriesByGroup.get(group.id);
      if (!groupEntries) return [];
      try {
        return [[group.id, computeBalances(groupEntries, group.baseCurrency).get(myMemberId) ?? 0]];
      } catch (error) {
        // The ledger throws on an inconsistent entry; one such group must not take down the whole inbox.
        console.error(`No inbox balance for group ${group.id}`, error);
        return [];
      }
    }),
  );
}

/**
 * The balance drawer, mounted at `/groups/:groupId/balances` inside the groups
 * sub-app. Computed with the shared ledger (`settleUp`), never in SQL.
 */
export const balancesRoutes = ({ db }: { db: Db }) =>
  new Hono<AuthEnv>()
    /**
     * Every member's balance in the base currency (positive = others owe them,
     * members in Group info order) and the suggested transfers: simplified when
     * the group simplifies debts, pairwise otherwise.
     */
    .get('/', async (c) => {
      const group = await findMyGroup(db, c.req.param('groupId'), c.get('user').id);
      if (!group) return c.json({ error: 'not_found' as const }, 404);
      const [memberRows, entryRows] = await Promise.all([
        db
          .select({ id: members.id })
          .from(members)
          .where(eq(members.groupId, group.id))
          .orderBy(asc(members.createdAt), asc(members.id)),
        db
          .select()
          .from(entries)
          .where(and(eq(entries.groupId, group.id), isNull(entries.deletedAt))),
      ]);
      const { balances, transfers } = settleUp(
        entryRows.map(toEntryDto),
        group,
        memberRows.map((m) => m.id),
      );
      return c.json({ baseCurrency: group.baseCurrency, simplifyDebts: group.simplifyDebts, balances, transfers }, 200);
    });

/**
 * Group settings (Group info → settings), mounted at `/groups/:groupId/settings`.
 * Any member may change them (ADR-0008).
 */
export const groupSettingsRoutes = ({ db }: { db: Db }) =>
  new Hono<AuthEnv>()
    /** Changes the given settings; answers with the updated settings. */
    .patch('/', zValidator('json', GroupSettingsUpdate), async (c) => {
      const group = await findMyGroup(db, c.req.param('groupId'), c.get('user').id);
      if (!group) return c.json({ error: 'not_found' as const }, 404);
      const update = c.req.valid('json');
      const userId = c.get('user').id;
      const current = await db.transaction(async (tx) => {
        const [row] = await tx.select().from(groups).where(eq(groups.id, group.id)).for('update');
        if (!row) return group;
        // Only the settings that really change go into the change history.
        const keys = (Object.keys(update) as (keyof GroupSettingsUpdate)[]).filter(
          (k) => update[k] !== undefined && update[k] !== row[k],
        );
        if (keys.length === 0) return row;
        const before: GroupSettingsSnapshot = {};
        const after: GroupSettingsSnapshot = {};
        for (const k of keys) {
          before[k] = row[k];
          after[k] = update[k]!;
        }
        const [updated] = await tx.update(groups).set(after).where(eq(groups.id, group.id)).returning();
        await recordChange(tx, {
          kind: 'settings.update',
          groupId: group.id,
          targetId: group.id,
          actorMemberId: await memberIdOfUser(tx, group.id, userId),
          before,
          after,
        });
        return updated ?? row;
      });
      return c.json({ simplifyDebts: current.simplifyDebts }, 200);
    });
