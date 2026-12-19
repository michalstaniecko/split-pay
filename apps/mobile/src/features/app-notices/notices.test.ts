import { AppNotice } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import { createDismissedNotices, noticeCopy, visibleNotices } from './notices';

let nextId = 0;
const notice = (overrides: Record<string, unknown> = {}): AppNotice =>
  AppNotice.parse({
    id: `00000000-0000-4000-8000-${String((nextId += 1)).padStart(12, '0')}`,
    maxVersion: '1.4.0',
    platforms: ['ios', 'android'],
    presentation: 'banner',
    dismissible: true,
    text: { en: { title: 'A new version is available', body: 'Update to get the latest fixes.' } },
    ...overrides,
  });

const ids = (notices: readonly AppNotice[]) => notices.map((n) => n.id);

describe('visibleNotices', () => {
  it('shows banners until they are dismissed', () => {
    const [kept, dismissed] = [notice(), notice()];
    expect(ids(visibleNotices([kept, dismissed], new Set([dismissed.id])).banners)).toEqual([kept.id]);
  });

  it('keeps a non-dismissible banner while the API serves it', () => {
    const sticky = notice({ dismissible: false });
    expect(ids(visibleNotices([sticky], new Set([sticky.id])).banners)).toEqual([sticky.id]);
  });

  it('shows one modal at a time, each only until it was seen', () => {
    const [first, second] = [notice({ presentation: 'modal' }), notice({ presentation: 'modal', dismissible: false })];
    expect(visibleNotices([first, second], new Set()).modal?.id).toBe(first.id);
    expect(visibleNotices([first, second], new Set([first.id])).modal?.id).toBe(second.id);
    expect(visibleNotices([first, second], new Set([first.id, second.id])).modal).toBeUndefined();
  });

  it('shows a notice with an unknown presentation as a banner', () => {
    const future = notice({ presentation: 'sheet' });
    expect(visibleNotices([future], new Set())).toEqual({ banners: [future], modal: undefined });
  });
});

describe('noticeCopy', () => {
  const pl = { title: 'Nowa wersja', body: 'Zaktualizuj aplikację.' };

  it("uses the app's language when the notice has it", () => {
    expect(noticeCopy(notice({ text: { en: { title: 'New', body: 'Update.' }, pl } }), 'pl')).toEqual(pl);
  });

  it('falls back to English', () => {
    const en = { title: 'New', body: 'Update.' };
    expect(noticeCopy(notice({ text: { en } }), 'pl')).toEqual(en);
    expect(noticeCopy(notice({ text: { en, pl } }), 'en')).toEqual(en);
  });
});

describe('createDismissedNotices', () => {
  const memory = () => {
    const values = new Map<string, string>();
    return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) };
  };

  it('remembers dismissals across restarts', () => {
    const storage = memory();
    createDismissedNotices(storage).dismiss('a');
    expect([...createDismissedNotices(storage).ids()]).toEqual(['a']);
  });

  it('tells subscribers and hands out a new set only on a new dismissal', () => {
    const dismissed = createDismissedNotices(memory());
    let calls = 0;
    dismissed.subscribe(() => (calls += 1));
    const before = dismissed.ids();
    expect(dismissed.ids()).toBe(before);
    dismissed.dismiss('a');
    dismissed.dismiss('a');
    expect(calls).toBe(1);
    expect(dismissed.ids()).not.toBe(before);
  });

  it('starts empty when the stored value is unreadable', () => {
    const storage = memory();
    storage.setItem('app-notices.dismissed', '{oops');
    expect(createDismissedNotices(storage).ids().size).toBe(0);
  });
});
