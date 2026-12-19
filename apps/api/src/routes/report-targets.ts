import {
  type ChangeKind,
  type GroupReportKind,
  type GroupReportTarget,
  type Id,
  MODERATED_GROUP_EMOJI,
  MODERATED_GROUP_NAME,
  MODERATED_MEMBER_NAME,
  type ReportSnapshot,
} from '@split-pay/shared';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Db } from '../db/client';
import { type AdminActionKind, changes, entries, groups, members, user } from '../db/schema';
import { recordChange, type Tx } from './change-log';
import { setEntryDeleted } from './entries';
import { toSharedGroup } from './group-access';

/** The reported content as it is now: what it says and the account answerable for it. */
export interface LocatedTarget<K extends GroupReportKind> {
  snapshot: ReportSnapshot<K>;
  /** The account an admin may block; `null` when nobody with an account is behind it. */
  reportedUserId: Id | null;
}

/** How one kind of group content is reported and removed by an admin (#220). */
interface GroupReportTargetKind<K extends GroupReportKind> {
  /** The target if it is in this group; `undefined` otherwise (existence not revealed). */
  locate(db: Tx, groupId: Id, targetId: Id): Promise<LocatedTarget<K> | undefined>;
  /** The admin action log kind of the removal. */
  removal: AdminActionKind;
  /**
   * Removes the content inside the admin's transaction and answers what the log records,
   * `undefined` when the target no longer exists. Idempotent: removing twice changes nothing more.
   */
  remove(tx: Tx, groupId: Id, targetId: Id): Promise<Record<string, unknown> | undefined>;
}

/** The id a group report's target is stored under. */
export const groupReportTargetId = (groupId: Id, target: GroupReportTarget): Id => {
  switch (target.kind) {
    case 'entry':
      return target.entryId;
    case 'member':
      return target.memberId;
    case 'group':
      return groupId;
  }
};

/** The changes that set a member's name. */
const MEMBER_NAME_CHANGES: ChangeKind[] = ['member.add', 'member.join', 'member.rename'];
/** The changes that set a group's name and emoji (groups can't be renamed yet). */
const GROUP_NAME_CHANGES: ChangeKind[] = ['group.create'];

/** The account of whoever made the latest of these changes to the target, if it still has one. */
async function latestActorAccount(db: Tx, groupId: Id, targetId: Id, kinds: ChangeKind[]): Promise<Id | null> {
  const actor = alias(members, 'actor');
  const [row] = await db
    .select({ userId: actor.userId })
    .from(changes)
    .innerJoin(actor, eq(actor.id, changes.actorMemberId))
    .where(and(eq(changes.groupId, groupId), eq(changes.targetId, targetId), inArray(changes.kind, kinds)))
    .orderBy(desc(changes.seq))
    .limit(1);
  return row?.userId ?? null;
}

const findMember = async (db: Tx, groupId: Id, memberId: Id) =>
  (await db.select().from(members).where(and(eq(members.id, memberId), eq(members.groupId, groupId))))[0];

const findGroup = async (db: Tx, groupId: Id) => (await db.select().from(groups).where(eq(groups.id, groupId)))[0];

export const groupReportTargets: { [K in GroupReportKind]: GroupReportTargetKind<K> } = {
  /** An entry's title, answered for by the account that added it ("added by"). */
  entry: {
    async locate(db, groupId, entryId) {
      const [row] = await db
        .select({ kind: entries.kind, title: entries.title, author: user.id })
        .from(entries)
        .leftJoin(user, eq(user.id, entries.createdBy))
        .where(and(eq(entries.id, entryId), eq(entries.groupId, groupId)));
      return row && { snapshot: { entryKind: row.kind, title: row.title }, reportedUserId: row.author };
    },
    removal: 'entry.delete',
    /** Soft-deletes the entry as a member's delete does (`entry.delete` in the history, no actor). */
    async remove(tx, groupId, entryId) {
      const group = await findGroup(tx, groupId);
      const [entry] = await tx
        .select()
        .from(entries)
        .where(and(eq(entries.id, entryId), eq(entries.groupId, groupId)))
        .for('update');
      if (!group || !entry) return undefined;
      const result = await setEntryDeleted(tx, toSharedGroup(group), entry.id, {
        deleted: true,
        baseVersion: entry.version,
        actorMemberId: null,
      });
      if (result.status !== 'changed') throw new Error(`entry removal ended as ${result.status}`);
      return { groupId, entryKind: entry.kind, title: entry.title, alreadyDeleted: entry.deletedAt !== null };
    },
  },
  /** A member's name: their own account, else whoever set the name. */
  member: {
    async locate(db, groupId, memberId) {
      const member = await findMember(db, groupId, memberId);
      if (!member) return undefined;
      return {
        snapshot: { displayName: member.displayName },
        reportedUserId: member.userId ?? (await latestActorAccount(db, groupId, memberId, MEMBER_NAME_CHANGES)),
      };
    },
    removal: 'member.rename',
    /** Renames the member to the placeholder (`member.rename` in the history, no actor). */
    async remove(tx, groupId, memberId) {
      const member = await findMember(tx, groupId, memberId);
      if (!member) return undefined;
      if (member.displayName !== MODERATED_MEMBER_NAME) {
        await tx.update(members).set({ displayName: MODERATED_MEMBER_NAME }).where(eq(members.id, member.id));
        await recordChange(tx, {
          kind: 'member.rename',
          groupId,
          targetId: member.id,
          actorMemberId: null,
          before: { displayName: member.displayName },
          after: { displayName: MODERATED_MEMBER_NAME },
        });
      }
      return { groupId, displayName: member.displayName };
    },
  },
  /** The group's name and emoji: whoever set them, else the owner. */
  group: {
    async locate(db, groupId) {
      const group = await findGroup(db, groupId);
      if (!group) return undefined;
      const owner = await findMember(db, groupId, group.ownerMemberId);
      return {
        snapshot: { name: group.name, emoji: group.emoji },
        reportedUserId: (await latestActorAccount(db, groupId, groupId, GROUP_NAME_CHANGES)) ?? owner?.userId ?? null,
      };
    },
    removal: 'group.rename',
    /** Renames the group to the placeholder with the default emoji. */
    async remove(tx, groupId) {
      const group = await findGroup(tx, groupId);
      if (!group) return undefined;
      await tx
        .update(groups)
        .set({ name: MODERATED_GROUP_NAME, emoji: MODERATED_GROUP_EMOJI })
        .where(eq(groups.id, group.id));
      return { groupId, name: group.name, emoji: group.emoji };
    },
  },
};
