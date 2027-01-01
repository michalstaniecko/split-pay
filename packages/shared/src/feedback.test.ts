import { describe, expect, it } from 'vitest';
import { FEEDBACK_MESSAGE_MAX_LENGTH, FeedbackIssueRequest, FeedbackRequest, suggestedFeedbackIssue } from './feedback';

describe('FeedbackRequest', () => {
  it('takes a kind and a trimmed message', () => {
    expect(FeedbackRequest.parse({ kind: 'feature', message: '  Eksport do CSV \n' })).toEqual({
      kind: 'feature',
      message: 'Eksport do CSV',
    });
  });

  it('rejects unknown kinds, blank and overlong messages', () => {
    expect(FeedbackRequest.safeParse({ kind: 'praise', message: 'x' }).success).toBe(false);
    expect(FeedbackRequest.safeParse({ kind: 'problem', message: '  \n ' }).success).toBe(false);
    const overlong = 'x'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH + 1);
    expect(FeedbackRequest.safeParse({ kind: 'problem', message: overlong }).success).toBe(false);
  });
});

describe('suggestedFeedbackIssue', () => {
  it('titles the issue with the first line and keeps the whole message as the body', () => {
    expect(suggestedFeedbackIssue('Eksport do CSV\n\nPrzydałby się w rozliczeniach.')).toEqual({
      title: 'Eksport do CSV',
      body: 'Eksport do CSV\n\nPrzydałby się w rozliczeniach.',
    });
  });

  it('shortens a long first line without splitting an emoji', () => {
    const { title } = suggestedFeedbackIssue('🧾'.repeat(200));
    expect(title).toBe(`${'🧾'.repeat(79)}…`);
  });

  it('suggests a valid issue for the longest message', () => {
    expect(FeedbackIssueRequest.safeParse(suggestedFeedbackIssue('x'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH))).success).toBe(true);
  });
});
