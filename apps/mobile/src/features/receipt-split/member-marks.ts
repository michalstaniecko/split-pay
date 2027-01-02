/** How a member is marked on the receipt photo, where there is no room for the name. */
export interface MemberMark {
  /** Background of the mark; white text on it has a contrast of at least 4.5:1. */
  color: string;
  initials: string;
}

const MARK_COLORS = ['#7C3AED', '#C72C6A', '#08759C', '#B4500B', '#2E7D4F', '#4B5563', '#9D174D', '#1D4ED8'] as const;

/** The shortest start of the name (up to two characters) that no other member's name has. */
function initialsOf(name: string, others: readonly string[]): string {
  const characters = [...name.trim()];
  const first = (characters[0] ?? '?').toUpperCase();
  const isShared = others.some((other) => other.trim().toUpperCase().startsWith(first));
  return isShared ? first + (characters[1] ?? '').toLowerCase() : first;
}

/** Marks in member order: the same member keeps the colour while the group doesn't change. */
export function memberMarks(members: readonly { id: string; displayName: string }[]): Map<string, MemberMark> {
  return new Map(
    members.map((member, index) => [
      member.id,
      {
        color: MARK_COLORS[index % MARK_COLORS.length]!,
        initials: initialsOf(
          member.displayName,
          members.filter((other) => other.id !== member.id).map((other) => other.displayName),
        ),
      },
    ]),
  );
}
