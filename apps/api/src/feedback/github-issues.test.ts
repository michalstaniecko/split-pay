import { describe, expect, it } from 'vitest';
import { feedbackIssue } from './feedback-issue';
import { gitHubIssues, gitHubIssuesFromEnv } from './github-issues';

const issue = { title: 'Eksport do CSV', body: 'Proszę', labels: ['needs-triage'] };

function trackerAnswering(response: Response, repository?: string) {
  const calls: { url: string; init: RequestInit }[] = [];
  const tracker = gitHubIssues({
    token: 'secret-token',
    repository,
    fetch: async (url, init) => {
      calls.push({ url, init });
      return response;
    },
  });
  return { tracker, calls };
}

describe('gitHubIssues', () => {
  it('creates the issue and returns its number and address', async () => {
    const url = 'https://github.com/o/r/issues/7';
    const { tracker, calls } = trackerAnswering(Response.json({ number: 7, html_url: url }, { status: 201 }), 'o/r');
    expect(await tracker.createIssue(issue)).toEqual({ number: 7, url });
    expect(calls[0]?.url).toBe('https://api.github.com/repos/o/r/issues');
    expect(new Headers(calls[0]?.init.headers).get('authorization')).toBe('Bearer secret-token');
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual(issue);
  });

  it('reports a refusal by status only', async () => {
    const { tracker } = trackerAnswering(new Response('Bad credentials', { status: 401 }));
    await expect(tracker.createIssue(issue)).rejects.toThrow(/^GitHub refused to create an issue: 401$/);
  });

  it('fails on an answer without an issue', async () => {
    const { tracker } = trackerAnswering(Response.json({ number: 7, html_url: 'javascript:alert(1)' }));
    await expect(tracker.createIssue(issue)).rejects.toThrow('without the created issue');
  });
});

describe('gitHubIssuesFromEnv', () => {
  it('is off without a token and refuses a malformed repository', () => {
    expect(gitHubIssuesFromEnv({})).toBeUndefined();
    expect(gitHubIssuesFromEnv({ GITHUB_ISSUES_TOKEN: 't' })).toBeDefined();
    expect(() => gitHubIssuesFromEnv({ GITHUB_ISSUES_TOKEN: 't', GITHUB_ISSUES_REPOSITORY: 'https://github.com/o/r' })).toThrow(
      'GITHUB_ISSUES_REPOSITORY',
    );
  });
});

describe('feedbackIssue', () => {
  it('names the app build, labels the kind and notifies nobody mentioned in the text', () => {
    const source = { platform: 'ios', appVersion: '1.2.0' } as const;
    expect(feedbackIssue({ title: 'Błąd', body: 'cc @octocat' }, { kind: 'problem', ...source })).toEqual({
      title: 'Błąd',
      body: 'cc @\u200boctocat\n\n---\n_From user feedback in the app, iOS 1.2.0._',
      labels: ['needs-triage', 'bug'],
    });
  });

  it('leaves the build out when it is unknown', () => {
    const { body, labels } = feedbackIssue({ title: 'CSV', body: 'CSV' }, { kind: 'feature', platform: null, appVersion: null });
    expect(body).toBe('CSV\n\n---\n_From user feedback in the app._');
    expect(labels).toEqual(['needs-triage', 'enhancement']);
  });
});
