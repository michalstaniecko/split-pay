import type { ActivityItem, ActivityPage, Change } from '@split-pay/shared';
import { parseKnownEntry } from '@/features/entries/received-entry';

/**
 * A recorded change of an entry whose snapshots this build can't read
 * (ADR-0033): shown as "Update the app to see this entry" and never undone
 * from here, since this build can't show what the undo would bring back.
 */
type UnsupportedEntryChange<C extends Change> = Omit<C, 'kind' | 'before' | 'after'> & { kind: 'entry.unsupported' };

/** A recorded change as it arrives from the API, its entry snapshots parsed. */
export type ReceivedChange<C extends Change = Change> = C | UnsupportedEntryChange<C>;

export type ReceivedActivityItem = ReceivedChange<ActivityItem>;
export type ReceivedActivityPage = Omit<ActivityPage, 'items'> & { items: ReceivedActivityItem[] };

/**
 * Parses the entry snapshots of a change from the API (`parseKnownEntry`):
 * an unknown category reads as `other`, and a snapshot this build can't read
 * makes the whole change unsupported. Other changes pass through.
 */
export function parseChange<C extends Change>(change: C): ReceivedChange<C> {
  switch (change.kind) {
    case 'entry.create':
    case 'entry.edit':
    case 'entry.delete':
    case 'entry.restore': {
      const before = change.before === null ? null : parseKnownEntry(change.before);
      const after = parseKnownEntry(change.after);
      if (after && (change.before === null || before)) return { ...change, before, after };
      const { before: _before, after: _after, ...rest } = change;
      return { ...rest, kind: 'entry.unsupported' };
    }
    default:
      return change;
  }
}

export const parseActivityPage = (page: ActivityPage): ReceivedActivityPage => ({
  ...page,
  items: page.items.map(parseChange),
});
