import { Category, Entry, Expense } from '@split-pay/shared';

/**
 * An entry this build can't read (ADR-0033): a kind or split mode added
 * after the build, or any shape it rejects. It keeps its place in lists as
 * "Update the app to see this entry", and nothing edits, deletes or counts it.
 */
export interface UnsupportedEntry {
  kind: 'unsupported';
  id: string;
  groupId: string;
  date: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  /** The entry as the API sent it, stored so an updated build can read it without a full resync. */
  payload: unknown;
}

/** An entry as it arrives from the API: one this build knows, or an unsupported one. */
export type ReceivedEntry = Entry | UnsupportedEntry;

const ListedFields = Expense.pick({
  id: true,
  groupId: true,
  date: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A category this build doesn't know reads as `other`; the rest of the entry still has to parse. */
function withKnownCategory(payload: unknown): unknown {
  if (!isRecord(payload) || !('category' in payload) || Category.safeParse(payload.category).success) return payload;
  return { ...payload, category: 'other' };
}

/** An entry this build fully reads, with unknown fields dropped and an unknown category as `other`; else `null`. */
export function parseKnownEntry(payload: unknown): Entry | null {
  const known = Entry.safeParse(withKnownCategory(payload));
  return known.success ? known.data : null;
}

/**
 * Parses one entry from the API. An unknown kind or split mode (or any shape
 * this build rejects) gives an `UnsupportedEntry`; `null` when not even the
 * fields a list row needs are there, so the caller skips it and the rest of
 * its group still syncs.
 */
export function parseEntry(payload: unknown): ReceivedEntry | null {
  const known = parseKnownEntry(payload);
  if (known) return known;
  const listed = ListedFields.safeParse(payload);
  return listed.success ? { kind: 'unsupported', ...listed.data, payload } : null;
}

/** Parses a list of entries from the API, skipping those `parseEntry` can't place. */
export const parseEntries = (payloads: readonly unknown[]): ReceivedEntry[] =>
  payloads.flatMap((payload) => parseEntry(payload) ?? []);

const ENTRY_KINDS = { expense: true, income: true, settlement: true } satisfies Record<Entry['kind'], true>;

/** An entry kind from the API (e.g. the inbox preview's), `unsupported` when this build doesn't know it. */
export const receivedKind = (kind: string): ReceivedEntry['kind'] =>
  Object.hasOwn(ENTRY_KINDS, kind) ? (kind as Entry['kind']) : 'unsupported';

/** An entry route answered with an entry this build can't read (ADR-0033). */
export class UnsupportedEntryError extends Error {
  constructor() {
    super('unsupported_entry');
  }
}

/**
 * The answer of an entry route (create, edit, delete, restore). This build
 * only changes entries it knows, so it only accepts a known entry back.
 */
export function requireKnownEntry(payload: unknown): Entry {
  const entry = parseKnownEntry(payload);
  if (!entry) throw new UnsupportedEntryError();
  return entry;
}

export const isKnownEntry = (entry: ReceivedEntry): entry is Entry => entry.kind !== 'unsupported';

/** The entries this build knows: what balances, totals and edits may use. */
export const knownEntries = (entries: readonly ReceivedEntry[]): Entry[] => entries.filter(isKnownEntry);
