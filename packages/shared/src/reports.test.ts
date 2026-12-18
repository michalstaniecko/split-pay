import { describe, expect, it } from 'vitest';
import { ContentReportRequest, PhotoReportRequest, REPORT_DETAILS_MAX_LENGTH } from './reports';

const photoId = '00000000-0000-4000-8000-000000000001';
const groupId = '00000000-0000-4000-8000-000000000002';
const entryId = '00000000-0000-4000-8000-000000000003';
const memberId = '00000000-0000-4000-8000-000000000004';

describe('PhotoReportRequest', () => {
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

describe('ContentReportRequest', () => {
  it('takes each kind of target with its ids', () => {
    expect(ContentReportRequest.parse({ kind: 'photo', photoId, reason: 'sexual' })).toEqual({
      kind: 'photo',
      photoId,
      reason: 'sexual',
      details: '',
    });
    expect(ContentReportRequest.parse({ kind: 'entry', groupId, entryId, reason: 'spam', details: ' ad ' })).toEqual({
      kind: 'entry',
      groupId,
      entryId,
      reason: 'spam',
      details: 'ad',
    });
    expect(ContentReportRequest.parse({ kind: 'member', groupId, memberId, reason: 'harassment' })).toEqual({
      kind: 'member',
      groupId,
      memberId,
      reason: 'harassment',
      details: '',
    });
    expect(ContentReportRequest.parse({ kind: 'group', groupId, reason: 'illegal' })).toEqual({
      kind: 'group',
      groupId,
      reason: 'illegal',
      details: '',
    });
  });

  it('reads a body without a kind but with a photo id as a photo report (older app builds)', () => {
    expect(ContentReportRequest.parse({ photoId, reason: 'violence', details: 'gore' })).toEqual({
      kind: 'photo',
      photoId,
      reason: 'violence',
      details: 'gore',
    });
  });

  it('rejects unknown kinds, missing ids, unknown reasons and overlong details', () => {
    expect(ContentReportRequest.safeParse({ kind: 'comment', groupId, reason: 'spam' }).success).toBe(false);
    expect(ContentReportRequest.safeParse({ kind: 'entry', groupId, reason: 'spam' }).success).toBe(false);
    expect(ContentReportRequest.safeParse({ kind: 'member', memberId, reason: 'spam' }).success).toBe(false);
    expect(ContentReportRequest.safeParse({ kind: 'group', reason: 'spam' }).success).toBe(false);
    expect(ContentReportRequest.safeParse({ kind: 'group', groupId, reason: 'ugly' }).success).toBe(false);
    expect(ContentReportRequest.safeParse({ reason: 'spam' }).success).toBe(false);
    // Not read as a photo report just because it carries a photo id.
    expect(ContentReportRequest.safeParse({ kind: 'entry', groupId, photoId, reason: 'spam' }).success).toBe(false);
    expect(
      ContentReportRequest.safeParse({ kind: 'group', groupId, reason: 'other', details: 'x'.repeat(REPORT_DETAILS_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
  });
});
