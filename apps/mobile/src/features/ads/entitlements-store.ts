import { Entitlement } from '@split-pay/shared';
import type { Session } from '@/features/moderation/use-session-area';

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

type Known = { userId: string; entitlements: Entitlement[] };

const KEY = 'ads.entitlements';

/** Malformed or foreign data is unknown; entitlements this build does not know are dropped. */
function parse(stored: string | null): Known | null {
  if (!stored) return null;
  try {
    const value: unknown = JSON.parse(stored);
    if (typeof value !== 'object' || value === null) return null;
    const { userId, entitlements } = value as { userId?: unknown; entitlements?: unknown };
    if (typeof userId !== 'string' || !Array.isArray(entitlements)) return null;
    return { userId, entitlements: entitlements.filter((e) => Entitlement.safeParse(e).success) };
  } catch {
    return null;
  }
}

const knownEquals = (a: Known | null, b: Known | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.userId === b.userId &&
    a.entitlements.length === b.entitlements.length &&
    a.entitlements.every((e, i) => e === b.entitlements[i]));

/**
 * The last known entitlements of the User signed in on this device (#137), so a restart
 * without network still knows whether they are ad-free. Set from `GET /me`'s answer,
 * forgotten on sign-out; mirrors the blocked-status store (`moderation.ts`). `undefined`
 * means never loaded for this User.
 */
export function createEntitlementsStore(storage: KeyValueStorage) {
  const listeners = new Set<() => void>();
  let known = parse(storage.getItem(KEY));
  const set = (next: Known | null) => {
    if (knownEquals(known, next)) return;
    known = next;
    storage.setItem(KEY, next ? JSON.stringify(next) : '');
    for (const listener of listeners) listener();
  };
  return {
    get: (userId: string | undefined): readonly Entitlement[] | undefined =>
      userId !== undefined && known?.userId === userId ? known.entitlements : undefined,
    remember(userId: string, entitlements: readonly Entitlement[]) {
      set({ userId, entitlements: [...entitlements] });
    },
    forget: () => set(null),
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type EntitlementsStore = ReturnType<typeof createEntitlementsStore>;

/**
 * Keeps `store` in step with the session: `GET /me`'s answer sets the User's
 * entitlements, signing out forgets them. Offline or on an error (`me` undefined)
 * the store is left as it is, and so it is when `/me` has no `entitlements` (an API
 * from before #131): a missing field must never crash the app on launch.
 */
export function syncEntitlements(
  { pending, userId }: Session,
  me: { entitlements?: readonly Entitlement[] } | undefined,
  store: EntitlementsStore,
): void {
  if (userId && Array.isArray(me?.entitlements)) store.remember(userId, me.entitlements);
  else if (!pending && !userId) store.forget();
}
