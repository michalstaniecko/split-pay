import type { FeedbackIssueRequest, FeedbackRequest } from '@split-pay/shared';
import { mutationOptions, type QueryClient, queryOptions } from '@tanstack/react-query';
import { DetailedError, parseResponse } from 'hono/client';
import { moderationKeys } from '@/features/moderation/moderation-query';
import { api } from '@/lib/api';

export const sendFeedbackMutation = () =>
  mutationOptions({ mutationFn: (feedback: FeedbackRequest) => parseResponse(api.feedback.$post({ json: feedback })) });

/** The account has sent as much feedback as it can in a day (429). */
export const isDailyFeedbackLimit = (error: unknown) => error instanceof DetailedError && error.statusCode === 429;

const fetchAdminFeedback = async () => parseResponse(api.admin.feedback.$get());
/** Open feedback as the admin panel shows it. */
export type AdminFeedback = Awaited<ReturnType<typeof fetchAdminFeedback>>['feedback'][number];

export const adminFeedbackQuery = () =>
  queryOptions({ queryKey: moderationKeys.feedback(), queryFn: fetchAdminFeedback });

/** Closing feedback in the admin panel. Each refreshes the list and the admin action log, also after a failure: another admin may have closed it. */
export function adminFeedbackMutations(queryClient: QueryClient) {
  const onSettled = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: moderationKeys.feedback() }),
      queryClient.invalidateQueries({ queryKey: moderationKeys.logs() }),
    ]);
  return {
    sendToGitHub: mutationOptions({
      mutationFn: ({ feedbackId, issue }: { feedbackId: string; issue: FeedbackIssueRequest }) =>
        parseResponse(api.admin.feedback[':feedbackId'].issue.$post({ param: { feedbackId }, json: issue })),
      onSettled,
    }),
    dismiss: mutationOptions({
      mutationFn: (feedbackId: string) =>
        parseResponse(api.admin.feedback[':feedbackId'].dismiss.$post({ param: { feedbackId } })),
      onSettled,
    }),
  };
}
