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
  if (notice.startsAt && now.getTime() < Date.parse(notice.startsAt)) return false;
  if (notice.endsAt && now.getTime() >= Date.parse(notice.endsAt)) return false;
  return true;
}
