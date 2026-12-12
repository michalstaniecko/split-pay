import { describe, expect, it, vi } from 'vitest';
import { createEntitlementsStore, syncEntitlements } from './entitlements-store';

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map<string, string>(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('entitlements store: last known entitlements per User', () => {
  it('knows nothing about a User until /me has answered', () => {
    const store = createEntitlementsStore(memoryStorage());
    expect(store.get('u1')).toBeUndefined();
    expect(store.get(undefined)).toBeUndefined();
  });

  it("remembers a User's entitlements, also across restarts", () => {
    const storage = memoryStorage();
    createEntitlementsStore(storage).remember('u1', ['ad_free']);

    const restarted = createEntitlementsStore(storage);
    expect(restarted.get('u1')).toEqual(['ad_free']);
  });

  it('remembers that a User holds none (so ads may show offline)', () => {
    const store = createEntitlementsStore(memoryStorage());
    store.remember('u1', []);
    expect(store.get('u1')).toEqual([]);
  });

  it("never hands one User's entitlements to another", () => {
    const store = createEntitlementsStore(memoryStorage());
    store.remember('u1', ['ad_free']);
    expect(store.get('u2')).toBeUndefined();
  });

  it('forgets them on sign-out, also across restarts', () => {
    const storage = memoryStorage();
    const store = createEntitlementsStore(storage);
    store.remember('u1', ['ad_free']);
    store.forget();

    expect(store.get('u1')).toBeUndefined();
    expect(createEntitlementsStore(storage).get('u1')).toBeUndefined();
  });

  it('treats malformed stored data as unknown', () => {
    for (const stored of [
      'not json',
      '[]',
      'null',
      '{"userId":"u1"}',
      '{"userId":1,"entitlements":[]}',
      '{"userId":"u1","entitlements":"ad_free"}',
    ]) {
      const store = createEntitlementsStore(memoryStorage({ 'ads.entitlements': stored }));
      expect(store.get('u1')).toBeUndefined();
    }
  });

  it('drops entitlements this build does not know, keeping the rest', () => {
    const store = createEntitlementsStore(
      memoryStorage({ 'ads.entitlements': '{"userId":"u1","entitlements":["ad_free","future_thing"]}' }),
    );
    expect(store.get('u1')).toEqual(['ad_free']);
  });

  it('notifies subscribers when what it knows changes, and only then', () => {
    const store = createEntitlementsStore(memoryStorage());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.remember('u1', ['ad_free']);
    store.remember('u1', ['ad_free']);
    store.remember('u1', []);
    store.forget();
    store.forget();
    unsubscribe();
    store.remember('u1', []);

    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe('syncEntitlements (keeps the store in step with the session)', () => {
  it("remembers /me's entitlements for the signed-in User", () => {
    const store = createEntitlementsStore(memoryStorage());
    syncEntitlements({ pending: false, userId: 'u1' }, { entitlements: ['ad_free'] }, store);
    expect(store.get('u1')).toEqual(['ad_free']);
  });

  it('keeps what it knew while /me has not answered (offline, error)', () => {
    const store = createEntitlementsStore(memoryStorage());
    store.remember('u1', ['ad_free']);
    syncEntitlements({ pending: false, userId: 'u1' }, undefined, store);
    expect(store.get('u1')).toEqual(['ad_free']);
  });

  it('keeps what it knew when /me has no entitlements (an API from before #131)', () => {
    const store = createEntitlementsStore(memoryStorage());
    syncEntitlements({ pending: false, userId: 'u1' }, {}, store);
    expect(store.get('u1')).toBeUndefined();
    store.remember('u1', ['ad_free']);
    syncEntitlements({ pending: false, userId: 'u1' }, {}, store);
    expect(store.get('u1')).toEqual(['ad_free']);
  });

  it('forgets on sign-out, but not while the stored session is still being read', () => {
    const store = createEntitlementsStore(memoryStorage());
    store.remember('u1', ['ad_free']);
    syncEntitlements({ pending: true, userId: undefined }, undefined, store);
    expect(store.get('u1')).toEqual(['ad_free']);

    syncEntitlements({ pending: false, userId: undefined }, undefined, store);
    expect(store.get('u1')).toBeUndefined();
  });
});
