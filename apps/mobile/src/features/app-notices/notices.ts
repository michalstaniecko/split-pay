import type { AppNotice, NoticeCopy } from '@split-pay/shared';
import { z } from 'zod';
import type { AppLocale } from '@/i18n/locale';

/** The notices to show now: banners above the inbox's group list, and at most one modal. */
export interface VisibleNotices {
  banners: AppNotice[];
  modal: AppNotice | undefined;
}

/**
 * The API already picked the notices for this build (ADR-0033); this only
 * hides what was dismissed on the device. A modal is shown once, so a seen one
 * never comes back. A non-dismissible banner stays while the API serves it.
 */
export function visibleNotices(notices: readonly AppNotice[], dismissed: ReadonlySet<string>): VisibleNotices {
  const seen = (notice: AppNotice) => dismissed.has(notice.id);
  return {
    banners: notices.filter((notice) => notice.presentation === 'banner' && !(notice.dismissible && seen(notice))),
    modal: notices.find((notice) => notice.presentation === 'modal' && !seen(notice)),
  };
}

/** The notice's text in the app's language, or in English when it has no translation. */
export const noticeCopy = (notice: AppNotice, locale: AppLocale): NoticeCopy => notice.text[locale] ?? notice.text.en;

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = 'app-notices.dismissed';
const NoticeIds = z.array(z.string());

function loadIds(storage: KeyValueStorage): ReadonlySet<string> {
  try {
    const ids = NoticeIds.safeParse(JSON.parse(storage.getItem(KEY) ?? '[]'));
    return new Set(ids.success ? ids.data : []);
  } catch {
    return new Set();
  }
}

/**
 * The ids of notices dismissed (or, for a modal, seen) on this device. Read
 * from storage on first use; `ids()` keeps returning the same set until a
 * dismissal, as `useSyncExternalStore` needs.
 */
export function createDismissedNotices(storage: KeyValueStorage) {
  let ids: ReadonlySet<string> | undefined;
  const listeners = new Set<() => void>();
  const read = (): ReadonlySet<string> => (ids ??= loadIds(storage));
  return {
    ids: read,
    dismiss(id: string): void {
      if (read().has(id)) return;
      ids = new Set([...read(), id]);
      storage.setItem(KEY, JSON.stringify([...ids]));
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
