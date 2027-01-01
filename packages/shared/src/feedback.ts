import { z } from 'zod';

/** What a user's feedback about the app is: a new option, a change to something that exists, or something that doesn't work. */
export const FEEDBACK_KINDS = ['feature', 'improvement', 'problem'] as const;
export const FeedbackKind = z.enum(FEEDBACK_KINDS);
export type FeedbackKind = z.infer<typeof FeedbackKind>;

export const FEEDBACK_MESSAGE_MAX_LENGTH = 2000;

/** Feedback one account can send in 24 hours. */
export const FEEDBACK_MAX_PER_DAY = 10;

/** `POST /feedback`. */
export const FeedbackRequest = z.object({
  kind: FeedbackKind,
  message: z.string().trim().min(1).max(FEEDBACK_MESSAGE_MAX_LENGTH),
});
export type FeedbackRequest = z.infer<typeof FeedbackRequest>;

export const FEEDBACK_ISSUE_TITLE_MAX_LENGTH = 200;
export const FEEDBACK_ISSUE_BODY_MAX_LENGTH = 5000;

/** `POST /admin/feedback/:feedbackId/issue`: the GitHub issue as the admin approved it. */
export const FeedbackIssueRequest = z.object({
  title: z.string().trim().min(1).max(FEEDBACK_ISSUE_TITLE_MAX_LENGTH),
  body: z.string().trim().min(1).max(FEEDBACK_ISSUE_BODY_MAX_LENGTH),
});
export type FeedbackIssueRequest = z.infer<typeof FeedbackIssueRequest>;

const SUGGESTED_TITLE_MAX_LENGTH = 80;

/** The issue the admin starts from: the message, titled with its first line. */
export function suggestedFeedbackIssue(message: string): FeedbackIssueRequest {
  const body = message.trim();
  const firstLine = body.split('\n', 1)[0]!.trim();
  const characters = [...firstLine];
  const title =
    characters.length <= SUGGESTED_TITLE_MAX_LENGTH
      ? firstLine
      : `${characters.slice(0, SUGGESTED_TITLE_MAX_LENGTH - 1).join('').trimEnd()}…`;
  return { title, body };
}

/** How an admin closed feedback. */
export type FeedbackResolution = 'sent' | 'dismissed';
