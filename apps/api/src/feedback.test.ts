import { randomUUID } from 'node:crypto';
import { FEEDBACK_MAX_PER_DAY } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp } from '../test/app';
import type { IssueTracker } from './feedback/issue-tracker';

type Session = { cookie: string };

const ADMIN = 'moderator@example.com';
const ISSUE = { number: 281, url: 'https://github.com/o/r/issues/281' };
const createIssue = vi.fn<IssueTracker['createIssue']>();

describe('feedback', () => {
  const { app, signIn, client, json } = createTestApp({ adminEmails: [ADMIN], issueTracker: { createIssue } });

  beforeEach(() => {
    createIssue.mockReset().mockResolvedValue(ISSUE);
  });

  const send = (session: Session, message = 'Eksport do CSV') =>
    client(session).feedback.$post({ json: { kind: 'feature', message } });
  const open = async (session: Session) => (await parseResponse(client(session).admin.feedback.$get())).feedback;
  const sendToGitHub = (session: Session, feedbackId: string, issue = { title: 'CSV', body: 'Eksport sald' }) =>
    client(session).admin.feedback[':feedbackId'].issue.$post({ param: { feedbackId }, json: issue });
  const dismiss = (session: Session, feedbackId: string) =>
    client(session).admin.feedback[':feedbackId'].dismiss.$post({ param: { feedbackId } });
  const log = async (session: Session, targetId: string) =>
    (await parseResponse(client(session).admin.actions.$get({ query: { targetId } }))).actions;

  async function setup() {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);
    expect((await send(ania)).status).toBe(201);
    const [item] = await open(admin);
    return { ania, admin, feedbackId: item!.id };
  }

  it('reaches the admin panel with its author and app build, and not GitHub', async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);
    const headers = { cookie: ania.cookie, 'x-app-platform': 'ios', 'x-app-version': '1.2.0' };
    const res = await app.request('/feedback', json({ kind: 'problem', message: ' Nie działa ' }, headers));
    expect(res.status).toBe(201);

    expect(await parseResponse(client(admin).admin.feedback.$get())).toEqual({
      canSendToGitHub: true,
      feedback: [
        {
          id: expect.any(String),
          kind: 'problem',
          message: 'Nie działa',
          platform: 'ios',
          appVersion: '1.2.0',
          createdAt: expect.any(String),
          authorEmail: 'ania@example.com',
        },
      ],
    });
    expect(createIssue).not.toHaveBeenCalled();
  });

  it('needs an account, and the panel an admin', async () => {
    const { ania, feedbackId } = await setup();
    expect((await app.request('/feedback', json({ kind: 'feature', message: 'x' }))).status).toBe(401);
    expect((await client(ania).admin.feedback.$get()).status).toBe(403);
    expect((await sendToGitHub(ania, feedbackId)).status).toBe(403);
    expect((await dismiss(ania, feedbackId)).status).toBe(403);
    expect(createIssue).not.toHaveBeenCalled();
  });

  it('is limited per account and day', async () => {
    const ania = await signIn('ania@example.com');
    const answers = await Promise.all(Array.from({ length: FEEDBACK_MAX_PER_DAY + 2 }, () => send(ania)));
    expect(answers.filter((res) => res.status === 201)).toHaveLength(FEEDBACK_MAX_PER_DAY);
    expect(answers.filter((res) => res.status === 429)).toHaveLength(2);
    expect((await send(await signIn('bartek@example.com'))).status).toBe(201);
  });

  it('is sent to GitHub as the admin approved it, without its author, and closed', async () => {
    const { admin, feedbackId } = await setup();
    const res = await sendToGitHub(admin, feedbackId);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ issue: ISSUE });

    expect(createIssue).toHaveBeenCalledWith({
      title: 'CSV',
      body: expect.stringMatching(/^Eksport sald\n/),
      labels: ['needs-triage', 'enhancement'],
    });
    expect(JSON.stringify(createIssue.mock.calls)).not.toContain('ania');
    expect(await open(admin)).toEqual([]);
    expect(await log(admin, feedbackId)).toEqual([
      expect.objectContaining({ action: 'feedback.send', details: { issueNumber: ISSUE.number, issueUrl: ISSUE.url } }),
    ]);
  });

  it('makes one issue even when sent twice at once', async () => {
    const { admin, feedbackId } = await setup();
    const answers = await Promise.all([sendToGitHub(admin, feedbackId), sendToGitHub(admin, feedbackId)]);
    expect(answers.map((res) => res.status).sort()).toEqual([201, 404]);
    expect(createIssue).toHaveBeenCalledTimes(1);
  });

  it('stays open and unlogged when GitHub fails', async () => {
    const { admin, feedbackId } = await setup();
    createIssue.mockRejectedValueOnce(new Error('GitHub refused to create an issue: 401'));
    const silenced = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await sendToGitHub(admin, feedbackId)).status).toBe(502);
    silenced.mockRestore();
    expect(await open(admin)).toHaveLength(1);
    expect(await log(admin, feedbackId)).toEqual([]);
    expect((await sendToGitHub(admin, feedbackId)).status).toBe(201);
  });

  it('can be dismissed once, which is logged', async () => {
    const { admin, feedbackId } = await setup();
    expect((await dismiss(admin, feedbackId)).status).toBe(200);
    expect((await dismiss(admin, feedbackId)).status).toBe(404);
    expect((await sendToGitHub(admin, feedbackId)).status).toBe(404);
    expect((await dismiss(admin, randomUUID())).status).toBe(404);
    expect(createIssue).not.toHaveBeenCalled();
    expect((await log(admin, feedbackId)).map((entry) => entry.action)).toEqual(['feedback.dismiss']);
  });

  it('goes with its author’s account', async () => {
    const { ania, admin } = await setup();
    await client(ania).me.$delete({ json: { removeName: false } });
    expect(await open(admin)).toEqual([]);
  });

  it('can only be read and dismissed without a GitHub token', async () => {
    const withoutGitHub = createTestApp({ adminEmails: [ADMIN] });
    const { admin, feedbackId } = await setup();
    const panel = withoutGitHub.client(admin).admin.feedback;
    expect((await parseResponse(panel.$get())).canSendToGitHub).toBe(false);
    const res = await panel[':feedbackId'].issue.$post({ param: { feedbackId }, json: { title: 'CSV', body: 'CSV' } });
    expect(res.status).toBe(503);
  });
});
