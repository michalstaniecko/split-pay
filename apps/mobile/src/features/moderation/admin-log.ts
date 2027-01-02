/**
 * Reading admin action log entries (#185, ADR-0030) for the admin panel.
 * `details` is free-form JSON written by each admin route (`recordAdminAction`
 * in the API); this picks out what the panel shows and ignores anything else,
 * so an older or unexpected shape shows less rather than breaking the list.
 */

/** The input this needs from an entry (`AdminLogEntry` from `moderation-query`). */
export interface AdminLogEntryInput {
  action: string;
  targetId: string;
  targetUser: { email: string } | null;
  details: Record<string, unknown>;
}

export interface RemovedBlock {
  reason: string | null;
  blockedBy: string | null;
  blockedAt: string | null;
}

export interface RemovedGrant {
  grantedBy: string | null;
  grantedAt: string | null;
  expiresAt: string | null;
}

export type LoggedEntitlement = 'ad_free' | 'premium';

/** What an entry changed, by action. `unknown`: an action this app version doesn't know. */
export type AdminLogDetails =
  | { action: 'photo.delete'; photoKind: 'receipt' | 'avatar' | null; closedReports: number }
  | { action: 'report.dismiss' }
  | { action: 'user.block'; reason: string | null }
  | { action: 'user.unblock'; removedBlock: RemovedBlock | null }
  | { action: 'entitlement.grant'; entitlement: LoggedEntitlement; expiresAt: string | null }
  | { action: 'entitlement.revoke'; entitlement: LoggedEntitlement; removedGrant: RemovedGrant | null }
  /** A notice created, changed or ended (#240): its English title after the action. */
  | { action: 'notice'; title: string | null }
  /** Feedback sent to GitHub: the issue made from it. */
  | { action: 'feedback.send'; issueUrl: string | null }
  | { action: 'feedback.dismiss' }
  | { action: 'unknown' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown) => (typeof value === 'string' && value !== '' ? value : null);

function noticeTitle(notice: unknown): string | null {
  const text = isRecord(notice) ? notice.text : null;
  const english = isRecord(text) ? text.en : null;
  return isRecord(english) ? str(english.title) : null;
}

const loggedEntitlement = (value: unknown): LoggedEntitlement => (value === 'premium' ? 'premium' : 'ad_free');

export function adminLogDetails(entry: AdminLogEntryInput): AdminLogDetails {
  const d = entry.details;
  switch (entry.action) {
    case 'photo.delete': {
      const kind = d.kind === 'receipt' || d.kind === 'avatar' ? d.kind : null;
      return { action: 'photo.delete', photoKind: kind, closedReports: Array.isArray(d.closedReports) ? d.closedReports.length : 0 };
    }
    case 'report.dismiss':
      return { action: 'report.dismiss' };
    case 'user.block':
      return { action: 'user.block', reason: str(d.reason) };
    case 'user.unblock': {
      const b = d.block;
      return {
        action: 'user.unblock',
        removedBlock: isRecord(b) ? { reason: str(b.reason), blockedBy: str(b.blockedBy), blockedAt: str(b.blockedAt) } : null,
      };
    }
    case 'entitlement.grant':
      return { action: 'entitlement.grant', entitlement: loggedEntitlement(d.entitlement), expiresAt: str(d.expiresAt) };
    case 'entitlement.revoke': {
      const g = d.grant;
      return {
        action: 'entitlement.revoke',
        entitlement: loggedEntitlement(d.entitlement),
        removedGrant: isRecord(g)
          ? { grantedBy: str(g.grantedBy), grantedAt: str(g.grantedAt), expiresAt: str(g.expiresAt) }
          : null,
      };
    }
    case 'notice.create':
    case 'notice.update':
    case 'notice.end':
      return { action: 'notice', title: noticeTitle(d.notice) };
    case 'feedback.send':
      return { action: 'feedback.send', issueUrl: str(d.issueUrl) };
    case 'feedback.dismiss':
      return { action: 'feedback.dismiss' };
    default:
      return { action: 'unknown' };
  }
}

/**
 * The email of the account an entry is about: the current account, else the
 * email the log kept (block, unblock, grant), else null (photos, reports,
 * a deleted account revoked).
 */
export const adminLogTargetEmail = (entry: AdminLogEntryInput): string | null =>
  entry.targetUser?.email ?? str(entry.details.email);
