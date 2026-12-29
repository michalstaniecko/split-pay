import {
  AppNotice,
  type AppVersion,
  type ClientVersion,
  type MinSupported,
  noticeAppliesTo,
  parseAppVersion,
} from '@split-pay/shared';
import { desc } from 'drizzle-orm';
import type { Db } from './db/client';
import { appNotices } from './db/schema';

const NO_MINIMUM = parseAppVersion('0.0.0')!;

/** Every version is supported: the default when `MIN_APP_VERSION_*` is unset. */
export const everyVersionSupported: MinSupported = { ios: NO_MINIMUM, android: NO_MINIMUM };

/**
 * `MIN_APP_VERSION_IOS` + `MIN_APP_VERSION_ANDROID` (ADR-0033): the oldest app
 * version each store build may be. Unset or empty = no minimum for that
 * platform. Throws, naming the variable, on a value that is not `MAJOR.MINOR.PATCH`.
 */
export function minSupportedFromEnv(env: Record<string, string | undefined>): MinSupported {
  const read = (name: string): AppVersion => {
    const value = env[name]?.trim();
    if (!value) return NO_MINIMUM;
    const version = parseAppVersion(value);
    if (!version) throw new Error(`${name} must be a version like 1.2.0 (MAJOR.MINOR.PATCH)`);
    return version;
  };
  return { ios: read('MIN_APP_VERSION_IOS'), android: read('MIN_APP_VERSION_ANDROID') };
}

type AppNoticeRow = typeof appNotices.$inferSelect;

/** A row with the fields and types of an `AppNotice`, not checked yet. */
export const noticeFields = (row: AppNoticeRow) => ({
  id: row.id,
  maxVersion: row.maxVersion,
  minVersion: row.minVersion ?? undefined,
  platforms: row.platforms,
  startsAt: row.startsAt?.toISOString(),
  endsAt: row.endsAt?.toISOString(),
  presentation: row.presentation,
  dismissible: row.dismissible,
  action: row.action ?? undefined,
  text: row.text,
});

/**
 * The notices `client` sees at `now` (ADR-0033), newest first. Rows can be
 * typed in by hand with SQL, so each is parsed; one that does not parse is logged
 * and left out.
 */
export async function noticesFor(db: Db, client: ClientVersion, now: Date): Promise<AppNotice[]> {
  const rows = await db.select().from(appNotices).orderBy(desc(appNotices.createdAt));
  return rows.flatMap((row) => {
    const notice = AppNotice.safeParse(noticeFields(row));
    if (!notice.success) {
      console.error(`[app-notices] row ${row.id} is not a valid notice`, notice.error.issues);
      return [];
    }
    return noticeAppliesTo(notice.data, client, now) ? [notice.data] : [];
  });
}
