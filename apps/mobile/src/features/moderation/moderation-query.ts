import type { ReportReason } from '@split-pay/shared';
import {
  infiniteQueryOptions,
  mutationOptions,
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { DetailedError, parseResponse } from 'hono/client';
import { photoKeys } from '@/features/photos/photos-query';
import { api } from '@/lib/api';
import type { ReportTarget } from './moderation';

/** Content reporting and the admin panel (#27, #220). Admin data is online-only. */
export const moderationKeys = {
  all: ['admin'] as const,
  reports: () => [...moderationKeys.all, 'reports'] as const,
  blocked: () => [...moderationKeys.all, 'blocked'] as const,
  adFree: () => [...moderationKeys.all, 'adFree'] as const,
  premium: () => [...moderationKeys.all, 'premium'] as const,
  feedback: () => [...moderationKeys.all, 'feedback'] as const,
  notices: () => [...moderationKeys.all, 'notices'] as const,
  aiUsage: () => [...moderationKeys.all, 'aiUsage'] as const,
  /** Every view of the admin action log. */
  logs: () => [...moderationKeys.all, 'log'] as const,
  /** The admin action log, all of it (`targetId` null) or one user's, photo's or report's. */
  log: (targetId: string | null) => [...moderationKeys.logs(), targetId] as const,
};

/**
 * Reports a photo, an entry, a member or a group the user can see (#27, #220).
 * The answer says nothing more than "reported".
 */
export const useReport = () =>
  useMutation({
    mutationFn: (input: ReportTarget & { reason: ReportReason; details: string }) =>
      parseResponse(api.reports.$post({ json: input })),
  });

/** Avatars of a group's members with their photo ids (same cache as `groupAvatarsQuery`). */
export const groupAvatarPhotosQuery = (groupId: string) =>
  queryOptions({
    queryKey: photoKeys.groupAvatars(groupId),
    queryFn: () => parseResponse(api.groups[':groupId'].avatars.$get({ param: { groupId } })),
    select: (data) => new Map(data.avatars.map((a) => [a.memberId, { photoId: a.photoId, url: a.url }])),
    retry: false,
  });

const fetchReports = async () => (await parseResponse(api.admin.reports.$get())).reports;
/** An open report as the admin panel shows it. */
export type AdminReport = Awaited<ReturnType<typeof fetchReports>>[number];

export const adminReportsQuery = () => queryOptions({ queryKey: moderationKeys.reports(), queryFn: fetchReports });

export const blockedAccountsQuery = () =>
  queryOptions({
    queryKey: moderationKeys.blocked(),
    queryFn: async () => (await parseResponse(api.admin.users.blocked.$get())).blocked,
  });

const fetchAdFreeGrants = async () => (await parseResponse(api.admin.users['ad-free'].$get())).adFree;
/** An `ad_free` grant as the admin panel shows it (one row per user and source; expired ones `active: false`). */
export type AdFreeGrant = Awaited<ReturnType<typeof fetchAdFreeGrants>>[number];

/** Ad-free users (#135): admin grants and purchases, expired ones too. */
export const adFreeGrantsQuery = () =>
  queryOptions({ queryKey: moderationKeys.adFree(), queryFn: fetchAdFreeGrants });

const fetchPremiumGrants = async () => (await parseResponse(api.admin.premium.$get())).premium;

/** Premium access (ADR-0037): purchases and admin grants, expired ones too; no trials. */
export const premiumGrantsQuery = () => queryOptions({ queryKey: moderationKeys.premium(), queryFn: fetchPremiumGrants });

/** A grant of either entitlement as the admin panel shows it. */
export type EntitlementGrantRow = AdFreeGrant;

const fetchAdminLogPage = async (targetId: string | null, cursor: string | null) =>
  parseResponse(
    api.admin.actions.$get({
      query: { ...(cursor ? { cursor } : {}), ...(targetId ? { targetId } : {}) },
    }),
  );
/** One entry of the admin action log (#185) as the API returns it, newest first. */
export type AdminLogEntry = Awaited<ReturnType<typeof fetchAdminLogPage>>['actions'][number];

/**
 * The admin action log (#185, ADR-0030), page by page: newest first, then
 * older entries on demand. `targetId` narrows it to one user, photo or report.
 * Under the admin keys, so every admin action refreshes it.
 */
export const adminLogQuery = (targetId: string | null = null) =>
  infiniteQueryOptions({
    queryKey: moderationKeys.log(targetId),
    queryFn: ({ pageParam }) => fetchAdminLogPage(targetId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });

/**
 * Granting and revoking ad-free. Each refreshes the list, the admin action log
 * and `/me`, since an admin may grant themselves. Grants from the panel are permanent
 * (`expiresAt: null`); the API also takes an expiry.
 */
export function adFreeMutations(queryClient: QueryClient) {
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: moderationKeys.adFree() }),
      queryClient.invalidateQueries({ queryKey: moderationKeys.logs() }),
      queryClient.invalidateQueries({ queryKey: ['me'] }),
    ]);
  return {
    grant: mutationOptions({
      mutationFn: (email: string) => parseResponse(api.admin.users['ad-free'].$post({ json: { email, expiresAt: null } })),
      onSuccess,
    }),
    revoke: mutationOptions({
      mutationFn: (userId: string) => parseResponse(api.admin.users[':userId']['ad-free'].$delete({ param: { userId } })),
      onSuccess,
    }),
  };
}

/** Granting premium for good and taking a grant back; each refreshes what the ad-free mutations do. */
export function premiumGrantMutations(queryClient: QueryClient) {
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: moderationKeys.premium() }),
      queryClient.invalidateQueries({ queryKey: moderationKeys.logs() }),
      queryClient.invalidateQueries({ queryKey: ['me'] }),
    ]);
  return {
    grant: mutationOptions({
      mutationFn: (email: string) => parseResponse(api.admin.premium.$post({ json: { email, expiresAt: null } })),
      onSuccess,
    }),
    revoke: mutationOptions({
      mutationFn: (userId: string) => parseResponse(api.admin.premium[':userId'].$delete({ param: { userId } })),
      onSuccess,
    }),
  };
}

/** A grant failed because no User has that email (404). */
export const isUnknownUserEmail = (error: unknown) => error instanceof DetailedError && error.statusCode === 404;

/**
 * Why the API refused a block (400): the account is an admin's (#165) or your own.
 * Undefined for any other failure.
 */
export function blockRefusal(error: unknown): 'admin' | 'self' | undefined {
  if (!(error instanceof DetailedError) || error.statusCode !== 400) return undefined;
  const data: unknown = (error.detail as { data?: unknown } | undefined)?.data;
  const code = typeof data === 'object' && data !== null && 'error' in data ? data.error : undefined;
  if (code === 'cannot_block_admin') return 'admin';
  if (code === 'cannot_block_self') return 'self';
  return undefined;
}

/** Admin actions; each refreshes the admin panel's lists. */
export function useAdminActions() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: moderationKeys.all });
  const removePhoto = useMutation({
    mutationFn: (photoId: string) => parseResponse(api.admin.photos[':photoId'].$delete({ param: { photoId } })),
    onSuccess,
  });
  const dismissReport = useMutation({
    mutationFn: (reportId: string) =>
      parseResponse(api.admin.reports[':reportId'].dismiss.$post({ param: { reportId } })),
    onSuccess,
  });
  const block = useMutation({
    mutationFn: (input: { userId: string; reason: string }) =>
      parseResponse(
        api.admin.users[':userId'].block.$post({ param: { userId: input.userId }, json: { reason: input.reason } }),
      ),
    onSuccess,
  });
  const unblock = useMutation({
    mutationFn: (userId: string) => parseResponse(api.admin.users[':userId'].block.$delete({ param: { userId } })),
    onSuccess,
  });
  // Redactions (#220, ADR-0032): replace the reported text and close the target's reports. Not undoable.
  const redactEntry = useMutation({
    mutationFn: (entryId: string) => parseResponse(api.admin.entries[':entryId'].redact.$post({ param: { entryId } })),
    onSuccess,
  });
  const redactMember = useMutation({
    mutationFn: (memberId: string) =>
      parseResponse(api.admin.members[':memberId'].redact.$post({ param: { memberId } })),
    onSuccess,
  });
  const redactGroup = useMutation({
    mutationFn: (groupId: string) => parseResponse(api.admin.groups[':groupId'].redact.$post({ param: { groupId } })),
    onSuccess,
  });
  return {
    removePhoto,
    dismissReport,
    block,
    unblock,
    redactEntry,
    redactMember,
    redactGroup,
  };
}
