import { availableGroupActions, canRenameMember, type Member, MemberRename } from '@split-pay/shared';
import type { GroupIdentity } from './group-identity';
import type { Named } from './member-name';

export type ParsedMemberName = { ok: true; displayName: string } | { ok: false };

/** Validates a member name typed in the add/rename form with the shared schema the API uses. */
export function parseMemberName(name: string): ParsedMemberName {
  const result = MemberRename.safeParse({ displayName: name });
  return result.success ? { ok: true, displayName: result.data.displayName } : { ok: false };
}

/** A row of the Group info members section. */
export interface MemberRow {
  id: string;
  displayName: string;
  isOwner: boolean;
  isMe: boolean;
  /** Member without account (GLOSSARY). */
  withoutAccount: boolean;
  canRename: boolean;
}

/**
 * Members as Group info lists them. `myUserId` is the signed-in user
 * (undefined while the session loads — then only members without an account
 * are renamable). In a local group (ADR-0021) the device member is me, there
 * is no owner, and anyone can be renamed.
 */
export function memberRows(
  group: Omit<GroupIdentity, 'members'> & { members: readonly Named<Member>[]; ownerMemberId: string },
  myUserId: string | undefined,
): MemberRow[] {
  if (group.local) {
    return group.members.map((member) => ({
      id: member.id,
      displayName: member.displayName,
      isOwner: false,
      isMe: member.id === group.deviceMemberId,
      withoutAccount: true,
      canRename: true,
    }));
  }
  return group.members.map((member) => ({
    id: member.id,
    displayName: member.displayName,
    isOwner: member.id === group.ownerMemberId,
    isMe: myUserId !== undefined && member.userId === myUserId,
    withoutAccount: member.userId === null,
    canRename: myUserId === undefined ? member.userId === null : canRenameMember(member, myUserId),
  }));
}

/** What I can do with a member from Group info and the member sheet. */
export interface MemberActions {
  rename: boolean;
  /** Report the member's name to the admins (#220). */
  report: boolean;
  /** Remove their account from the group (#220, ADR-0032); they stay as a member without an account. */
  removeFromGroup: boolean;
}

/**
 * The actions on a member: renaming as `memberRows` allows, but not in an
 * archived group (read-only); reporting and removing anyone but me, in a
 * synced group (`availableGroupActions`), archived or not. Only a member with
 * an account can be removed — there is no account to remove otherwise.
 */
export function memberActions(row: MemberRow, group: { local?: boolean; archivedAt: string | null }): MemberActions {
  const actions = availableGroupActions(group);
  return {
    rename: row.canRename && group.archivedAt === null,
    report: actions.reporting && !row.isMe,
    removeFromGroup: actions.removingMembers && !row.isMe && !row.withoutAccount,
  };
}

/** Whether the member offers anything at all, so its row opens the member sheet. */
export const hasMemberActions = (actions: MemberActions) => actions.rename || actions.report || actions.removeFromGroup;
