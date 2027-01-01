import { z } from 'zod';
import type { IssueTracker } from './issue-tracker';

export interface GitHubIssuesConfig {
  /** Fine-grained personal access token with *Issues: read and write* on the repository. */
  token: string;
  /** `owner/name`. */
  repository?: string | undefined;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

const DEFAULT_REPOSITORY = 'michalstaniecko/split-pay';
const REPOSITORY_NAME = /^[\w-]+\/[\w.-]+$/;
const TIMEOUT_MS = 15_000;

const GitHubIssue = z.object({ number: z.number().int(), html_url: z.url({ protocol: /^https$/ }) });

/** Issues in a GitHub repository. Errors carry only the status: never the token or GitHub's response body. */
export function gitHubIssues({ token, repository = DEFAULT_REPOSITORY, fetch: doFetch = fetch }: GitHubIssuesConfig): IssueTracker {
  return {
    async createIssue(issue) {
      const res = await doFetch(`https://api.github.com/repos/${repository}/issues`, {
        method: 'POST',
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
          // GitHub refuses requests without a user agent.
          'user-agent': 'split-pay-api',
          'x-github-api-version': '2026-03-10',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        body: JSON.stringify(issue),
      });
      if (!res.ok) {
        await res.body?.cancel();
        throw new Error(`GitHub refused to create an issue: ${res.status}`);
      }
      const created = GitHubIssue.safeParse(await res.json());
      if (!created.success) throw new Error('GitHub answered without the created issue');
      return { number: created.data.number, url: created.data.html_url };
    },
  };
}

/** The tracker from `GITHUB_ISSUES_*` environment variables, or `undefined` without a token. Throws on a malformed repository. */
export function gitHubIssuesFromEnv(env: Record<string, string | undefined>): IssueTracker | undefined {
  const token = env.GITHUB_ISSUES_TOKEN?.trim();
  if (!token) return undefined;
  const repository = env.GITHUB_ISSUES_REPOSITORY?.trim() || undefined;
  if (repository && !REPOSITORY_NAME.test(repository)) throw new Error('GITHUB_ISSUES_REPOSITORY must be owner/name');
  return gitHubIssues({ token, repository });
}
