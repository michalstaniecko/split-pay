import type { AdminReport, ReportKind } from '@split-pay/shared';

/** What a report card in the admin panel shows of the reported content and what it offers. */
export interface AdminReportView {
  kind: ReportKind;
  /** The reported photo; `null` for other content and once the photo is gone. */
  photoUrl: string | null;
  /** The reported text as it was when reported; `null` for photos and untitled settlements. */
  text: string | null;
  /** False once a reported photo was removed (only a photo goes away for good). */
  removable: boolean;
  /** A member whose name was removed with their account (ADR-0019): shown as "Deleted user". */
  deletedName: boolean;
}

export function adminReportView(report: AdminReport): AdminReportView {
  const none = { photoUrl: null, text: null, removable: true, deletedName: false };
  switch (report.kind) {
    case 'receipt':
    case 'avatar':
      return { ...none, kind: report.kind, photoUrl: report.photo?.url ?? null, removable: report.photo !== null };
    case 'entry':
      return { ...none, kind: report.kind, text: report.snapshot.title };
    case 'member':
      return { ...none, kind: report.kind, text: report.snapshot.displayName, deletedName: report.snapshot.displayName === null };
    case 'group':
      return { ...none, kind: report.kind, text: `${report.snapshot.emoji} ${report.snapshot.name}` };
  }
}
