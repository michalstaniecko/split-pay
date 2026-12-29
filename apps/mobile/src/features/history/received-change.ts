import {
  type ActivityItem,
  type ActivityPage,
  AttendanceRange,
  type Change,
  type ChangeData,
  type ChangeKind,
} from '@split-pay/shared';
import { z } from 'zod';
import { parseKnownEntry } from '@/features/entries/received-entry';

type UnsupportedKind = 'entry.unsupported' | 'change.unsupported';

/**
 * A recorded change this build can't read (ADR-0033): `entry.unsupported` when
 * only the entry in it is unknown, `change.unsupported` for a kind added after
 * the build or a shape it rejects. Shown as "Update the app to see …" and never
 * undone from here, since this build can't show what the undo would bring back.
 */
type UnsupportedChange<C extends Change> = Omit<C, 'kind' | 'before' | 'after'> & { kind: UnsupportedKind };

/** A recorded change as it arrives from the API: one this build knows, or an unsupported one. */
export type ReceivedChange<C extends Change = Change> = C | UnsupportedChange<C>;

export type ReceivedActivityItem = ReceivedChange<ActivityItem>;
export type ReceivedActivityPage = Omit<ActivityPage, 'items'> & { items: ReceivedActivityItem[] };

type EntryChangeKind = Extract<ChangeKind, `entry.${string}`>;
type OtherChangeKind = Exclude<ChangeKind, EntryChangeKind>;

const ENTRY_CHANGE_KINDS = {
  'entry.create': true,
  'entry.edit': true,
  'entry.delete': true,
  'entry.restore': true,
} satisfies Record<EntryChangeKind, true>;

const Nothing = z.object({});
const Named = z.object({ displayName: z.string().nullable() });
const Attending = z.object({ attendance: z.array(AttendanceRange).nullable() });
const Settings = z.object({ simplifyDebts: z.boolean().optional() });

/** The snapshots `describeChange` reads, per kind. */
const SNAPSHOTS = {
  'group.create': z.object({ after: z.object({ name: z.string(), emoji: z.string() }) }),
  'group.archive': Nothing,
  'group.unarchive': Nothing,
  'member.add': z.object({ after: Named }),
  'member.join': z.object({ after: Named }),
  'member.leave': Nothing,
  'member.remove': Nothing,
  'member.rename': z.object({ before: Named, after: Named }),
  'member.attendance': z.object({ before: Attending, after: Attending }),
  'settings.update': z.object({ after: Settings }),
  claim: Nothing,
  'claim.undo': Nothing,
} satisfies Record<OtherChangeKind, z.ZodType>;

const isEntryChange = (change: ChangeData): change is Extract<ChangeData, { kind: EntryChangeKind }> =>
  Object.hasOwn(ENTRY_CHANGE_KINDS, change.kind);

const isReadable = (change: ChangeData): boolean =>
  Object.hasOwn(SNAPSHOTS, change.kind) && SNAPSHOTS[change.kind as OtherChangeKind].safeParse(change).success;

function unsupported<C extends Change>(change: C, kind: UnsupportedKind): UnsupportedChange<C> {
  const { before: _before, after: _after, ...rest } = change;
  return { ...rest, kind };
}

/**
 * Parses a change from the API. The entries in it are parsed with
 * `parseKnownEntry`, so an unknown category reads as `other`; a change this
 * build can't read becomes unsupported and keeps its place in the list.
 */
export function parseChange<C extends Change>(change: C): ReceivedChange<C> {
  if (!isEntryChange(change)) return isReadable(change) ? change : unsupported(change, 'change.unsupported');
  const before = change.before === null ? null : parseKnownEntry(change.before);
  const after = parseKnownEntry(change.after);
  if (after && (change.before === null || before)) return { ...change, before, after };
  return unsupported(change, 'entry.unsupported');
}

const ListedFields = z.object({
  id: z.string(),
  groupId: z.string(),
  targetId: z.string(),
  kind: z.string(),
  createdAt: z.string(),
});
const ListedActivityFields = ListedFields.extend({
  group: z.object({ id: z.string(), name: z.string(), emoji: z.string(), color: z.string() }),
});

export const isUnsupported = <C extends Change>(change: ReceivedChange<C>): change is UnsupportedChange<C> =>
  change.kind === 'entry.unsupported' || change.kind === 'change.unsupported';

/** Parses a list of changes, skipping those without even the fields a list row needs. */
export const parseChanges = (changes: readonly Change[]): ReceivedChange[] =>
  changes.filter((change) => ListedFields.safeParse(change).success).map((change) => parseChange(change));

export const parseActivityPage = (page: ActivityPage): ReceivedActivityPage => ({
  ...page,
  items: page.items.filter((item) => ListedActivityFields.safeParse(item).success).map((item) => parseChange(item)),
});
