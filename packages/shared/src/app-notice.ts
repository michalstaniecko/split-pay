import { z } from 'zod';
import { AppVersion, type ClientVersion, compareVersions } from './app-version';

const NoticeCopy = z.object({
  title: z.string().trim().min(1),
  body: z.string().trim().min(1),
  actionLabel: z.string().trim().min(1).optional(),
});
export type NoticeCopy = z.output<typeof NoticeCopy>;

/** Unknown presentations fall back to a banner, so a build keeps showing notices the API adds later. */
const NoticePresentation = z.enum(['banner', 'modal']).catch('banner');
export type NoticePresentation = z.output<typeof NoticePresentation>;

/** `store` opens the platform's store page. */
const NoticeAction = z.union([z.literal('store'), z.object({ url: z.url({ protocol: /^https?$/ }) })]);
export type NoticeAction = z.output<typeof NoticeAction>;

/**
 * A notice the API shows to chosen app versions (ADR-0033), a row in
 * `app_notices`. It applies while `minVersion <= version <= maxVersion` on one
 * of `platforms`, from `startsAt` (inclusive) until `endsAt` (exclusive).
 * Text is plain, per locale, with English required as the fallback.
 */
export const AppNotice = z.object({
  id: z.uuid(),
  maxVersion: AppVersion,
  minVersion: AppVersion.optional(),
  platforms: z.array(z.enum(['ios', 'android'])),
  startsAt: z.iso.datetime({ offset: true }).optional(),
  endsAt: z.iso.datetime({ offset: true }).optional(),
  presentation: NoticePresentation,
  dismissible: z.boolean(),
  action: NoticeAction.optional(),
  text: z.object({ en: NoticeCopy, pl: NoticeCopy.optional() }),
});
export type AppNotice = z.output<typeof AppNotice>;

const isOrdered = (start: string | undefined, end: string | undefined) => !start || !end || Date.parse(start) < Date.parse(end);

/**
 * A notice as an admin enters it (#240). Stricter than `AppNotice`, which has to
 * read whatever a newer API sends: here a typo is an error, not a fallback.
 */
export const NewAppNotice = AppNotice.omit({ id: true })
  .extend({
    platforms: AppNotice.shape.platforms.min(1),
    presentation: z.enum(['banner', 'modal']),
    action: z.union([z.literal('store'), z.object({ url: z.url({ protocol: /^https$/ }) })]).optional(),
  })
  .refine((notice) => !notice.minVersion || compareVersions(notice.minVersion, notice.maxVersion) <= 0, {
    path: ['minVersion'],
    message: 'minVersion is above maxVersion',
  })
  .refine((notice) => isOrdered(notice.startsAt, notice.endsAt), { path: ['endsAt'], message: 'endsAt is not after startsAt' });
export type NewAppNotice = z.output<typeof NewAppNotice>;

export type NoticeStatus = 'scheduled' | 'active' | 'ended';

/** Where a notice is in its life at `now`: `startsAt` is inclusive, `endsAt` exclusive. */
export function noticeStatus(notice: Pick<AppNotice, 'startsAt' | 'endsAt'>, now: Date): NoticeStatus {
  if (notice.endsAt && now.getTime() >= Date.parse(notice.endsAt)) return 'ended';
  if (notice.startsAt && now.getTime() < Date.parse(notice.startsAt)) return 'scheduled';
  return 'active';
}

/** A list of notices where one that does not parse is dropped and the others are kept. */
export const AppNotices = z.array(z.unknown()).transform((items) =>
  items.flatMap((item) => {
    const notice = AppNotice.safeParse(item);
    return notice.success ? [notice.data] : [];
  }),
);

/**
 * Whether `notice` is shown to `client` at `now`. Only store builds are
 * targeted: a `current` client (no version headers: the web export, scripts)
 * is always the version the API was deployed with, and `platforms` never
 * names the web, so neither ever gets a notice.
 */
export function noticeAppliesTo(notice: AppNotice, client: ClientVersion, now: Date): boolean {
  if (client.kind === 'current' || client.platform === 'web') return false;
  if (!notice.platforms.includes(client.platform)) return false;
  if (compareVersions(client.version, notice.maxVersion) > 0) return false;
  if (notice.minVersion && compareVersions(client.version, notice.minVersion) < 0) return false;
  return noticeStatus(notice, now) === 'active';
}
