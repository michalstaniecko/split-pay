import type { AdminReport } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import { adminReportView } from './admin-report';

const ID = '00000000-0000-4000-8000-0000000000a1';
const common = {
  id: ID,
  reason: 'harassment',
  details: '',
  createdAt: '2026-12-19T10:00:00.000Z',
  reporter: null,
  reportedUser: null,
} as const;
const inGroup = { groupId: ID, targetId: ID } as const;

describe('a report in the admin panel (#220)', () => {
  it('shows a reported photo while it exists, and offers to remove it only then', () => {
    const photo = { id: ID, kind: 'receipt', groupId: ID, entryId: ID, url: 'https://r2.example/receipt.jpg' } as const;
    expect(adminReportView({ ...common, kind: 'receipt', photo })).toEqual({
      kind: 'receipt',
      photoUrl: 'https://r2.example/receipt.jpg',
      text: null,
      removable: true,
      deletedName: false,
    });
    expect(adminReportView({ ...common, kind: 'avatar', photo: null })).toMatchObject({ photoUrl: null, removable: false });
  });

  it('shows the reported text as it was when reported', () => {
    const entry: AdminReport = { ...common, ...inGroup, kind: 'entry', snapshot: { entryKind: 'expense', title: 'Pizza' } };
    expect(adminReportView(entry)).toEqual({ kind: 'entry', photoUrl: null, text: 'Pizza', removable: true, deletedName: false });
    expect(
      adminReportView({ ...common, ...inGroup, kind: 'entry', snapshot: { entryKind: 'settlement', title: null } }),
    ).toMatchObject({ text: null, removable: true });
    expect(
      adminReportView({ ...common, ...inGroup, kind: 'member', snapshot: { displayName: 'Zenek' } }),
    ).toMatchObject({ kind: 'member', text: 'Zenek', deletedName: false });
    expect(
      adminReportView({ ...common, ...inGroup, kind: 'group', snapshot: { name: 'Mazury', emoji: '⛵' } }),
    ).toMatchObject({ kind: 'group', text: '⛵ Mazury' });
  });

  it('marks a member name removed with its account', () => {
    expect(
      adminReportView({ ...common, ...inGroup, kind: 'member', snapshot: { displayName: null } }),
    ).toMatchObject({ text: null, deletedName: true });
  });
});
