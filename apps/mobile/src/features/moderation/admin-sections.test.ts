import { describe, expect, it } from 'vitest';
import { ADMIN_SECTIONS, adminSectionOf } from './admin-sections';

describe('adminSectionOf', () => {
  it('reads every section from its own id', () => {
    expect(ADMIN_SECTIONS.map((section) => adminSectionOf(section))).toEqual([...ADMIN_SECTIONS]);
  });

  it('opens no section for a missing, unknown or repeated parameter', () => {
    expect(adminSectionOf(undefined)).toBeNull();
    expect(adminSectionOf('users')).toBeNull();
    expect(adminSectionOf(['reports', 'log'])).toBeNull();
  });
});
