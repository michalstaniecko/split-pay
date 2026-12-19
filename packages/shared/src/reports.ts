import { z } from 'zod';
import { type EntryKind, Id } from './model';

/**
 * Content reporting (DSA, App Store 1.2; SPEC "Reporting"): anyone who can
 * see a receipt photo, an avatar, an entry, a member's name or a group can
 * report it with a reason; an admin reviews open reports, removes the content
 * or dismisses the report, and can block the account behind it.
 */
export const REPORT_REASONS = ['illegal', 'sexual', 'violence', 'harassment', 'privacy', 'spam', 'other'] as const;
export const ReportReason = z.enum(REPORT_REASONS);
export type ReportReason = z.infer<typeof ReportReason>;

export const REPORT_DETAILS_MAX_LENGTH = 1000;

/** Photos are reported by id (`POST /reports`), whatever group they are in. */
export const PHOTO_REPORT_KINDS = ['receipt', 'avatar'] as const;
export type PhotoReportKind = (typeof PHOTO_REPORT_KINDS)[number];
/** Text content is reported inside its group (`POST /groups/:groupId/reports`). */
export const GROUP_REPORT_KINDS = ['entry', 'member', 'group'] as const;
export type GroupReportKind = (typeof GROUP_REPORT_KINDS)[number];
export const REPORT_KINDS = [...PHOTO_REPORT_KINDS, ...GROUP_REPORT_KINDS] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

const ReportFields = {
  reason: ReportReason,
  /** Free text, optional. */
  details: z.string().trim().max(REPORT_DETAILS_MAX_LENGTH).default(''),
};

/** `POST /reports`: report a photo. */
export const PhotoReportRequest = z.object({ photoId: Id, ...ReportFields });
export type PhotoReportRequest = z.infer<typeof PhotoReportRequest>;

/** What a group-scoped report is about. */
export const GroupReportTarget = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('entry'), entryId: Id }),
  z.object({ kind: z.literal('member'), memberId: Id }),
  z.object({ kind: z.literal('group') }),
]);
export type GroupReportTarget = z.infer<typeof GroupReportTarget>;

/** `POST /groups/:groupId/reports`: report an entry, a member's name or the group itself. */
export const GroupReportRequest = z.object({ target: GroupReportTarget, ...ReportFields });
export type GroupReportRequest = z.infer<typeof GroupReportRequest>;

/**
 * What the reported content said when it was reported, so the admin judges
 * the reported text even after it was edited.
 */
export const ReportSnapshots = {
  entry: z.object({
    entryKind: z.enum(['expense', 'income', 'settlement'] satisfies EntryKind[]),
    title: z.string().nullable(),
  }),
  member: z.object({ displayName: z.string().nullable() }),
  group: z.object({ name: z.string(), emoji: z.string() }),
} satisfies Record<GroupReportKind, z.ZodType>;
export type ReportSnapshot<K extends GroupReportKind = GroupReportKind> = z.infer<(typeof ReportSnapshots)[K]>;

/** How an admin closed a report. */
export type ReportResolution = 'removed' | 'dismissed';

const ReportAccount = z.object({ id: Id, email: z.string() });

const AdminReportFields = {
  id: Id,
  reason: ReportReason,
  details: z.string(),
  createdAt: z.string(),
  reporter: ReportAccount.nullable(),
  /** The account an admin may block: the uploader, the author or whoever set the name. */
  reportedUser: ReportAccount.extend({ name: z.string(), blocked: z.boolean() }).nullable(),
};

/** The reported photo; `null` once it was removed. `url` is short-lived, `null` without storage. */
const ReportedPhoto = z
  .object({
    id: Id,
    kind: z.enum(PHOTO_REPORT_KINDS),
    groupId: Id.nullable(),
    entryId: Id.nullable(),
    url: z.string().nullable(),
  })
  .nullable();

const groupReport = <K extends GroupReportKind>(kind: K) =>
  z.object({ ...AdminReportFields, kind: z.literal(kind), groupId: Id, targetId: Id, snapshot: ReportSnapshots[kind] });

/** An open report as `GET /admin/reports` lists it, by kind. */
export const AdminReport = z.discriminatedUnion('kind', [
  z.object({ ...AdminReportFields, kind: z.literal('receipt'), photo: ReportedPhoto }),
  z.object({ ...AdminReportFields, kind: z.literal('avatar'), photo: ReportedPhoto }),
  groupReport('entry'),
  groupReport('member'),
  groupReport('group'),
]);
export type AdminReport = z.infer<typeof AdminReport>;

/**
 * What an admin's removal leaves in place of a reported name (#220): neutral
 * text instead of deleting, since entries and balances refer to the member
 * and the group. The group emoji goes back to the default one.
 */
export const MODERATED_MEMBER_NAME = 'Member';
export const MODERATED_GROUP_NAME = 'Group';
export const MODERATED_GROUP_EMOJI = '👥';

/** Better Auth error code when a blocked account tries to sign in (403). */
export const ACCOUNT_BLOCKED = 'ACCOUNT_BLOCKED';

/** `POST /admin/users/:userId/block`: an internal note on why. */
export const AccountBlockRequest = z.object({
  reason: z.string().trim().max(REPORT_DETAILS_MAX_LENGTH).default(''),
});
export type AccountBlockRequest = z.infer<typeof AccountBlockRequest>;
