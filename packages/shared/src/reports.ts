import { z } from 'zod';
import { Id } from './model';

/**
 * Content reporting (DSA, App Store 1.2, SPEC "Photos"): anyone who can see a
 * receipt photo, an avatar, an entry, a member or a group can report it with a
 * reason; an admin reviews open reports, removes or redacts the content or
 * dismisses the report, and can block the account behind it.
 */
export const REPORT_REASONS = ['illegal', 'sexual', 'violence', 'harassment', 'privacy', 'spam', 'other'] as const;
export const ReportReason = z.enum(REPORT_REASONS);
export type ReportReason = z.infer<typeof ReportReason>;

export const REPORT_DETAILS_MAX_LENGTH = 1000;

/** What a report is about. */
export const REPORT_TARGET_KINDS = ['photo', 'entry', 'member', 'group'] as const;
export const ReportTargetKind = z.enum(REPORT_TARGET_KINDS);
export type ReportTargetKind = z.infer<typeof ReportTargetKind>;

const reportFields = {
  reason: ReportReason,
  details: z.string().trim().max(REPORT_DETAILS_MAX_LENGTH).default(''),
};

/**
 * `POST /reports` from app builds before #220: a photo, without `kind`. Strict, so
 * a malformed report of another kind is rejected, not read as a photo report.
 */
export const PhotoReportRequest = z.strictObject({ photoId: Id, ...reportFields });
export type PhotoReportRequest = z.infer<typeof PhotoReportRequest>;

const ContentReportByKind = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('photo'), photoId: Id, ...reportFields }),
  z.object({ kind: z.literal('entry'), groupId: Id, entryId: Id, ...reportFields }),
  z.object({ kind: z.literal('member'), groupId: Id, memberId: Id, ...reportFields }),
  z.object({ kind: z.literal('group'), groupId: Id, ...reportFields }),
]);

/**
 * `POST /reports`: report a photo, an entry, a member or a group (#220).
 * `details` is free text, optional. A body without `kind` is a photo report
 * (older app builds keep working).
 */
export const ContentReportRequest = z.union([
  ContentReportByKind,
  PhotoReportRequest.transform((report) => ({ kind: 'photo' as const, ...report })),
]);
export type ContentReportRequest = z.output<typeof ContentReportRequest>;

/** What an admin redaction leaves in place of a reported entry title or group name (#220). */
export const REDACTED_TEXT = '—';

/** The emoji a redacted group gets back: the first one the create-group form offers. */
export const DEFAULT_GROUP_EMOJI = '👥';

/** How an admin closed a report. */
export type ReportResolution = 'removed' | 'dismissed';

/** Better Auth error code when a blocked account tries to sign in (403). */
export const ACCOUNT_BLOCKED = 'ACCOUNT_BLOCKED';

/** `POST /admin/users/:userId/block`: an internal note on why. */
export const AccountBlockRequest = z.object({
  reason: z.string().trim().max(REPORT_DETAILS_MAX_LENGTH).default(''),
});
export type AccountBlockRequest = z.infer<typeof AccountBlockRequest>;
