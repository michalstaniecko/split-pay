export interface NewIssue {
  title: string;
  body: string;
  labels: string[];
}

export interface CreatedIssue {
  number: number;
  url: string;
}

/** Where approved feedback goes. */
export interface IssueTracker {
  createIssue(issue: NewIssue): Promise<CreatedIssue>;
}
