/**
 * Whether the Conversation nudges to add people (#150): the group still has
 * only its creator as a member and is not archived (nobody can be added to an
 * archived one). Not dismissible: it goes away once a second member exists.
 */
export function showsAddPeopleBanner(group: { members: readonly unknown[]; archivedAt: string | null }): boolean {
  return group.members.length === 1 && group.archivedAt === null;
}
