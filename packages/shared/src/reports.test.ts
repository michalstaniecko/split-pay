import { describe, expect, it } from 'vitest';
import {
  AdminReport,
  GROUP_REPORT_KINDS,
  GroupReportRequest,
  PHOTO_REPORT_KINDS,
  PhotoReportRequest,
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_KINDS,
} from './reports';

describe('PhotoReportRequest', () => {
  const photoId = '00000000-0000-4000-8000-000000000001';

  it('takes a photo, a reason and optional details (trimmed)', () => {
    expect(PhotoReportRequest.parse({ photoId, reason: 'sexual' })).toEqual({ photoId, reason: 'sexual', details: '' });
    expect(PhotoReportRequest.parse({ photoId, reason: 'other', details: '  spam link  ' })).toEqual({
      photoId,
      reason: 'other',
      details: 'spam link',
    });
  });

  it('rejects unknown reasons, missing photo ids and overlong details', () => {
    expect(PhotoReportRequest.safeParse({ photoId, reason: 'ugly' }).success).toBe(false);
    expect(PhotoReportRequest.safeParse({ reason: 'spam' }).success).toBe(false);
    expect(
      PhotoReportRequest.safeParse({ photoId, reason: 'other', details: 'x'.repeat(REPORT_DETAILS_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
  });
});

describe('GroupReportRequest', () => {
  const entryId = '00000000-0000-4000-8000-000000000002';

  it('takes an entry, a member or the group as the target', () => {
    expect(GroupReportRequest.parse({ target: { kind: 'entry', entryId }, reason: 'spam' })).toEqual({
      target: { kind: 'entry', entryId },
      reason: 'spam',
      details: '',
    });
    expect(GroupReportRequest.parse({ target: { kind: 'member', memberId: entryId }, reason: 'harassment' }).target).toEqual(
      { kind: 'member', memberId: entryId },
    );
    expect(GroupReportRequest.parse({ target: { kind: 'group' }, reason: 'other', details: ' x ' })).toMatchObject({
      target: { kind: 'group' },
      details: 'x',
    });
  });

  it('rejects photo kinds, unknown kinds and a target without its id', () => {
    for (const target of [{ kind: 'receipt', photoId: entryId }, { kind: 'chat' }, { kind: 'entry' }, { kind: 'member', entryId }]) {
      expect(GroupReportRequest.safeParse({ target, reason: 'spam' }).success).toBe(false);
    }
  });
});

describe('report kinds', () => {
  it('are the photo kinds and the group kinds, each once', () => {
    expect(REPORT_KINDS).toEqual([...PHOTO_REPORT_KINDS, ...GROUP_REPORT_KINDS]);
    expect(new Set(REPORT_KINDS).size).toBe(REPORT_KINDS.length);
  });
});

describe('AdminReport', () => {
  const base = {
    id: '00000000-0000-4000-8000-000000000003',
    reason: 'spam',
    details: '',
    createdAt: '2026-12-19T10:00:00.000Z',
    reporter: null,
    reportedUser: null,
  };
  const groupId = '00000000-0000-4000-8000-000000000004';

  it('carries the snapshot its kind records', () => {
    const entry = { ...base, kind: 'entry', groupId, targetId: groupId, snapshot: { entryKind: 'settlement', title: null } };
    expect(AdminReport.parse(entry)).toEqual(entry);
    const group = { ...base, kind: 'group', groupId, targetId: groupId, snapshot: { name: 'Mazury', emoji: '⛵' } };
    expect(AdminReport.parse(group)).toEqual(group);
    expect(AdminReport.safeParse({ ...group, snapshot: { displayName: 'Ania' } }).success).toBe(false);
  });

  it('keeps the photo of photo reports, null once removed', () => {
    expect(AdminReport.parse({ ...base, kind: 'avatar', photo: null })).toMatchObject({ kind: 'avatar', photo: null });
  });
});
