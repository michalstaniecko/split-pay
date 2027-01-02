import type { AppPlatform, FeedbackIssueRequest, FeedbackKind } from '@split-pay/shared';
import type { NewIssue } from './issue-tracker';

const KIND_LABELS: Record<FeedbackKind, string> = {
  feature: 'enhancement',
  improvement: 'enhancement',
  problem: 'bug',
};
const PLATFORM_NAMES: Record<AppPlatform, string> = { ios: 'iOS', android: 'Android', web: 'web' };

const ZERO_WIDTH_SPACE = '\u200b';
/** Keeps an `@name` in a user's text from notifying the GitHub account of that name. */
const withoutMentions = (text: string) => text.replace(/@(?=[a-z\d])/gi, `@${ZERO_WIDTH_SPACE}`);

export interface FeedbackSource {
  kind: FeedbackKind;
  platform: AppPlatform | null;
  appVersion: string | null;
}

/** The public issue made from feedback: the text the admin approved and the app build, never who wrote it. */
export function feedbackIssue({ title, body }: FeedbackIssueRequest, source: FeedbackSource): NewIssue {
  const build = source.platform && source.appVersion ? `, ${PLATFORM_NAMES[source.platform]} ${source.appVersion}` : '';
  return {
    title: withoutMentions(title),
    body: `${withoutMentions(body)}\n\n---\n_From user feedback in the app${build}._`,
    labels: ['needs-triage', KIND_LABELS[source.kind]],
  };
}
