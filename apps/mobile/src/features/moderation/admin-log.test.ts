import { describe, expect, it } from 'vitest';
import { adminLogDetails, adminLogTargetEmail } from './admin-log';

const USER = '00000000-0000-4000-8000-0000000000a1';
const entry = (action: string, details: Record<string, unknown>, targetUser: { email: string } | null = null) => ({
  action,
  targetId: USER,
  targetUser,
  details,
});

describe('admin action log entries (#185)', () => {
  it('reads what each action changed', () => {
    expect(
      adminLogDetails(entry('photo.delete', { kind: 'avatar', uploadedBy: USER, closedReports: ['a', 'b'] })),
    ).toEqual({ action: 'photo.delete', photoKind: 'avatar', closedReports: 2 });
    expect(adminLogDetails(entry('report.dismiss', {}))).toEqual({ action: 'report.dismiss' });
    expect(adminLogDetails(entry('user.block', { email: 'ola@example.com', reason: 'spam' }))).toEqual({
      action: 'user.block',
      reason: 'spam',
    });
    expect(
      adminLogDetails(
        entry('user.unblock', {
          email: 'ola@example.com',
          block: { reason: 'spam', blockedBy: 'admin@example.com', blockedAt: '2026-12-01T10:00:00.000Z' },
        }),
      ),
    ).toEqual({
      action: 'user.unblock',
      removedBlock: { reason: 'spam', blockedBy: 'admin@example.com', blockedAt: '2026-12-01T10:00:00.000Z' },
    });
    expect(adminLogDetails(entry('user.unblock', { email: null, block: null }))).toEqual({
      action: 'user.unblock',
      removedBlock: null,
    });
    expect(adminLogDetails(entry('entitlement.grant', { entitlement: 'ad_free', expiresAt: null }))).toEqual({
      action: 'entitlement.grant',
      expiresAt: null,
    });
    expect(
      adminLogDetails(
        entry('entitlement.revoke', {
          grant: { grantedBy: 'admin@example.com', grantedAt: '2026-12-01T10:00:00.000Z', expiresAt: null },
        }),
      ),
    ).toEqual({
      action: 'entitlement.revoke',
      removedGrant: { grantedBy: 'admin@example.com', grantedAt: '2026-12-01T10:00:00.000Z', expiresAt: null },
    });
  });

  it('shows less instead of failing on unexpected details or unknown actions', () => {
    expect(adminLogDetails(entry('photo.delete', { kind: 42, closedReports: 'x' }))).toEqual({
      action: 'photo.delete',
      photoKind: null,
      closedReports: 0,
    });
    expect(adminLogDetails(entry('user.block', {}))).toEqual({ action: 'user.block', reason: null });
    expect(adminLogDetails(entry('entitlement.revoke', { grant: 'gone' }))).toEqual({
      action: 'entitlement.revoke',
      removedGrant: null,
    });
    expect(adminLogDetails(entry('group.delete', {}))).toEqual({ action: 'unknown' });
  });

  it("names the target account: the current account first, then the email the log kept", () => {
    expect(adminLogTargetEmail(entry('user.block', { email: 'old@example.com' }, { email: 'now@example.com' }))).toBe(
      'now@example.com',
    );
    expect(adminLogTargetEmail(entry('user.block', { email: 'old@example.com' }))).toBe('old@example.com');
    expect(adminLogTargetEmail(entry('report.dismiss', {}))).toBeNull();
  });
});

describe('removals of reported content (#220)', () => {
  it('keep the text that was removed and how many reports they closed', () => {
    expect(adminLogDetails(entry('entry.delete', { groupId: USER, title: 'Pizza', closedReports: ['a'] }))).toEqual({
      action: 'entry.delete',
      removedText: 'Pizza',
      closedReports: 1,
    });
    expect(adminLogDetails(entry('member.rename', { displayName: 'Zenek', closedReports: ['a', 'b'] }))).toEqual({
      action: 'member.rename',
      removedText: 'Zenek',
      closedReports: 2,
    });
    expect(adminLogDetails(entry('group.rename', { name: 'Mazury', emoji: '⛵', closedReports: [] }))).toEqual({
      action: 'group.rename',
      removedText: '⛵ Mazury',
      closedReports: 0,
    });
  });

  it('show no text when there was none (an untitled settlement, a removed name)', () => {
    expect(adminLogDetails(entry('entry.delete', { title: null }))).toEqual({
      action: 'entry.delete',
      removedText: null,
      closedReports: 0,
    });
    expect(adminLogDetails(entry('member.rename', { displayName: null }))).toMatchObject({ removedText: null });
  });
});
