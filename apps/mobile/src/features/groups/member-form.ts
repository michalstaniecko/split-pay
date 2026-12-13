import { canRenameMember, type Member, MemberRename } from '@split-pay/shared';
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
