import type { Member } from '@split-pay/shared';

/**
 * Who I am in a group and who its members are — what any group, local or
 * synced, needs wherever "me" and the members are decided: the `local` flag
 * (absent = synced; a local group, ADR-0021), a local group's device member
 * ("Ja") and the members. A group detail (`GroupDetail`) is one.
 */
export interface GroupIdentity {
  local?: boolean;
  deviceMemberId?: string;
  members: readonly Pick<Member, 'id' | 'userId'>[];
}
