import type { NewAppNotice } from '@split-pay/shared';
import { mutationOptions, type QueryClient, queryOptions } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { api } from '@/lib/api';
import { moderationKeys } from './moderation-query';

const fetchNotices = async () => (await parseResponse(api.admin.notices.$get())).notices;
/** An in-app notice in the admin panel; `notice` is null when its row is not a valid notice. */
export type AdminNotice = Awaited<ReturnType<typeof fetchNotices>>[number];

export const adminNoticesQuery = () => queryOptions({ queryKey: moderationKeys.notices(), queryFn: fetchNotices });

/** Changes of in-app notices (#240). Each refreshes the list and the admin action log. */
export function noticeMutations(queryClient: QueryClient) {
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: moderationKeys.notices() }),
      queryClient.invalidateQueries({ queryKey: moderationKeys.logs() }),
    ]);
  return {
    /** Creates a notice, or replaces the one with `noticeId`. */
    save: mutationOptions({
      mutationFn: ({ noticeId, notice }: { noticeId: string | null; notice: NewAppNotice }) =>
        noticeId === null
          ? parseResponse(api.admin.notices.$post({ json: notice }))
          : parseResponse(api.admin.notices[':noticeId'].$put({ param: { noticeId }, json: notice })),
      onSuccess,
    }),
    end: mutationOptions({
      mutationFn: (noticeId: string) => parseResponse(api.admin.notices[':noticeId'].end.$post({ param: { noticeId } })),
      onSuccess,
    }),
  };
}
