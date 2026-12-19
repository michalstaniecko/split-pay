import { describe, expect, it } from 'vitest';
import { type ReportTarget, reportRequest, reportRoute, reportTargetFromParams } from './report-target';

const GROUP = '00000000-0000-4000-8000-0000000000a1';
const ID = '00000000-0000-4000-8000-0000000000b2';

describe('report targets (#220)', () => {
  const targets: ReportTarget[] = [
    { kind: 'photo', photoId: ID },
    { kind: 'entry', groupId: GROUP, entryId: ID },
    { kind: 'member', groupId: GROUP, memberId: ID },
    { kind: 'group', groupId: GROUP },
  ];

  it.each(targets)('survive the trip through the report sheet route: $kind', (target) => {
    const { pathname, params } = reportRoute(target);
    expect(pathname).toBe('/report');
    expect(reportTargetFromParams(params)).toEqual(target);
  });

  it('opens nothing for incomplete or unknown params', () => {
    expect(reportTargetFromParams({})).toBeUndefined();
    expect(reportTargetFromParams({ kind: 'entry', groupId: GROUP })).toBeUndefined();
    expect(reportTargetFromParams({ kind: 'member', memberId: ID })).toBeUndefined();
    expect(reportTargetFromParams({ kind: 'chat', groupId: GROUP })).toBeUndefined();
    expect(reportTargetFromParams({ kind: 'photo', photoId: 'not-an-id' })).toBeUndefined();
  });

  it('files a photo report by photo id and the rest in their group', () => {
    const report = { reason: 'spam', details: 'x' } as const;
    expect(reportRequest({ kind: 'photo', photoId: ID }, report)).toEqual({
      endpoint: 'photo',
      json: { photoId: ID, reason: 'spam', details: 'x' },
    });
    expect(reportRequest({ kind: 'entry', groupId: GROUP, entryId: ID }, report)).toEqual({
      endpoint: 'group',
      groupId: GROUP,
      json: { target: { kind: 'entry', entryId: ID }, reason: 'spam', details: 'x' },
    });
    expect(reportRequest({ kind: 'member', groupId: GROUP, memberId: ID }, report)).toMatchObject({
      groupId: GROUP,
      json: { target: { kind: 'member', memberId: ID } },
    });
    expect(reportRequest({ kind: 'group', groupId: GROUP }, report)).toMatchObject({
      groupId: GROUP,
      json: { target: { kind: 'group' } },
    });
  });
});
