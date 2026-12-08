import { describe, expect, it } from 'vitest';
import { showsAddPeopleBanner } from './add-people';

const member = { id: 'm1' };

describe('showsAddPeopleBanner', () => {
  it('shows while the group has only one member', () => {
    expect(showsAddPeopleBanner({ members: [member], archivedAt: null })).toBe(true);
  });

  it('hides once a second member exists', () => {
    expect(showsAddPeopleBanner({ members: [member, { id: 'm2' }], archivedAt: null })).toBe(false);
  });

  it('hides in an archived group', () => {
    expect(showsAddPeopleBanner({ members: [member], archivedAt: '2026-12-01T10:00:00.000Z' })).toBe(false);
  });

  it('hides for a group without members (not loaded yet)', () => {
    expect(showsAddPeopleBanner({ members: [], archivedAt: null })).toBe(false);
  });
});
