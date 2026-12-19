import type { MinorAmount } from './money';

/**
 * Whether `userId` may permanently delete the group — the owner's only extra
 * permission (ADR-0008). Ownership follows the owner *member*: whoever holds
 * it (including someone who claimed it) is the owner. When the owner member
 * has no account — the owner deleted their account (ADR-0010) or left the
 * group — nobody holds the permission, so it falls to every member;
 * otherwise such a group could never be deleted.
 */
export function canDeleteGroup(
  group: { ownerMemberId: string },
  members: readonly { id: string; userId: string | null }[],
  userId: string,
): boolean {
  const me = members.find((m) => m.userId === userId);
  if (!me) return false;
  const owner = members.find((m) => m.id === group.ownerMemberId);
  return me.id === group.ownerMemberId || owner?.userId == null;
}

/** A member may leave a group only when their balance is zero (SPEC "Group and account lifecycle"). */
export const canLeaveGroup = (balance: MinorAmount): boolean => balance === 0;

/** Why a member may not remove another member's account from the group (#220, ADR-0032). */
export type MemberRemovalRefusal = 'use_leave' | 'no_account' | 'owner';

/**
 * Whether the member `myMemberId` may remove the account of `target` from the
 * group; `null` = allowed. Any member may (no roles, ADR-0008), except:
 * yourself (`use_leave` — leaving checks the balance), a member without an
 * account (`no_account` — nothing to remove) and the owner's member (`owner`).
 * The balance does not matter: the member stays, without an account.
 */
export function memberRemovalRefusal(
  group: { ownerMemberId: string },
  target: { id: string; userId: string | null },
  myMemberId: string,
): MemberRemovalRefusal | null {
  if (target.id === myMemberId) return 'use_leave';
  if (target.userId === null) return 'no_account';
  if (target.id === group.ownerMemberId) return 'owner';
  return null;
}
