import { type GroupReportRequest, Id, type PhotoReportRequest, type ReportReason } from '@split-pay/shared';
import { z } from 'zod';

/**
 * What the report sheet reports (#27, #220): a photo anywhere, or an entry, a
 * member's name or the group itself inside a group. Doubles as the sheet's
 * route params, so a target survives navigation as plain strings.
 */
export const ReportTarget = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('photo'), photoId: Id }),
  z.object({ kind: z.literal('entry'), groupId: Id, entryId: Id }),
  z.object({ kind: z.literal('member'), groupId: Id, memberId: Id }),
  z.object({ kind: z.literal('group'), groupId: Id }),
]);
export type ReportTarget = z.infer<typeof ReportTarget>;

/** Opens the report sheet for a target (`router.push(reportRoute(…))`). */
export const reportRoute = (target: ReportTarget) => ({ pathname: '/report' as const, params: target });

/** The target the report sheet was opened for; `undefined` for incomplete or foreign params. */
export function reportTargetFromParams(params: Record<string, string | string[] | undefined>): ReportTarget | undefined {
  const parsed = ReportTarget.safeParse(params);
  return parsed.success ? parsed.data : undefined;
}

/** The API request that files a report: photos by id, everything else in its group. */
export function reportRequest(
  target: ReportTarget,
  report: { reason: ReportReason; details: string },
): { endpoint: 'photo'; json: PhotoReportRequest } | { endpoint: 'group'; groupId: string; json: GroupReportRequest } {
  switch (target.kind) {
    case 'photo':
      return { endpoint: 'photo', json: { photoId: target.photoId, ...report } };
    case 'entry':
      return { endpoint: 'group', groupId: target.groupId, json: { target: { kind: 'entry', entryId: target.entryId }, ...report } };
    case 'member':
      return {
        endpoint: 'group',
        groupId: target.groupId,
        json: { target: { kind: 'member', memberId: target.memberId }, ...report },
      };
    case 'group':
      return { endpoint: 'group', groupId: target.groupId, json: { target: { kind: 'group' }, ...report } };
  }
}
