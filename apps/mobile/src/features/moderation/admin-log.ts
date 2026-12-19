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

/** What an entry changed, by action. `unknown`: an action this app version doesn't know. */
export type AdminLogDetails =
  | { action: 'photo.delete'; photoKind: 'receipt' | 'avatar' | null; closedReports: number }
  /** Reported content removed (#220): the entry's title, the member's or group's name it had. */
  | { action: 'entry.delete' | 'member.rename' | 'group.rename'; removedText: string | null; closedReports: number }
  | { action: 'report.dismiss' }
  | { action: 'user.block'; reason: string | null }
  | { action: 'user.unblock'; removedBlock: RemovedBlock | null }
  | { action: 'entitlement.grant'; expiresAt: string | null }
  | { action: 'entitlement.revoke'; removedGrant: RemovedGrant | null }
  | { action: 'unknown' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown) => (typeof value === 'string' && value !== '' ? value : null);
const closedReports = (d: Record<string, unknown>) => (Array.isArray(d.closedReports) ? d.closedReports.length : 0);

export function adminLogDetails(entry: AdminLogEntryInput): AdminLogDetails {
  const d = entry.details;
  switch (entry.action) {
    case 'photo.delete': {
      const kind = d.kind === 'receipt' || d.kind === 'avatar' ? d.kind : null;
      return { action: 'photo.delete', photoKind: kind, closedReports: closedReports(d) };
    }
    case 'entry.delete':
      return { action: entry.action, removedText: str(d.title), closedReports: closedReports(d) };
    case 'member.rename':
      return { action: entry.action, removedText: str(d.displayName), closedReports: closedReports(d) };
    case 'group.rename': {
      const name = str(d.name);
      const removedText = name && [str(d.emoji), name].filter((part) => part !== null).join(' ');
      return { action: entry.action, removedText, closedReports: closedReports(d) };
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
      return { action: 'entitlement.grant', expiresAt: str(d.expiresAt) };
    case 'entitlement.revoke': {
      const g = d.grant;
      return {
        action: 'entitlement.revoke',
        removedGrant: isRecord(g)
          ? { grantedBy: str(g.grantedBy), grantedAt: str(g.grantedAt), expiresAt: str(g.expiresAt) }
          : null,
      };
    }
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
