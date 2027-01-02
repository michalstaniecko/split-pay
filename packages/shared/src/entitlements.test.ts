import { describe, expect, it } from 'vitest';
import { EntitlementGrantRequest, activeEntitlements, hasEntitlement, isGrantActive } from './entitlements';

const now = new Date('2026-06-01T12:00:00.000Z');

describe('isGrantActive', () => {
  it('is active when the grant never expires', () => {
    expect(isGrantActive({ expiresAt: null }, now)).toBe(true);
  });

  it('is active until its expiry, which is exclusive', () => {
    expect(isGrantActive({ expiresAt: '2026-06-01T12:00:00.001Z' }, now)).toBe(true);
    expect(isGrantActive({ expiresAt: new Date('2026-06-01T12:00:00.000Z') }, now)).toBe(false);
    expect(isGrantActive({ expiresAt: '2026-05-31T00:00:00.000Z' }, now)).toBe(false);
  });
});

describe('activeEntitlements', () => {
  it('gives nothing without grants', () => {
    expect(activeEntitlements([], now)).toEqual([]);
  });

  it('keeps a permanent grant', () => {
    expect(activeEntitlements([{ entitlement: 'ad_free', source: 'admin', expiresAt: null }], now)).toEqual([
      'ad_free',
    ]);
  });

  it('keeps a grant that expires later', () => {
    const grants = [
      { entitlement: 'ad_free', source: 'admin', expiresAt: new Date('2026-06-02T00:00:00.000Z') },
    ] as const;
    expect(activeEntitlements(grants, now)).toEqual(['ad_free']);
  });

  it('drops a grant that has expired', () => {
    const grants = [
      { entitlement: 'ad_free', source: 'admin', expiresAt: new Date('2026-05-31T00:00:00.000Z') },
    ] as const;
    expect(activeEntitlements(grants, now)).toEqual([]);
  });

  it('treats a grant expiring exactly now as expired', () => {
    const grants = [{ entitlement: 'ad_free', source: 'admin', expiresAt: new Date(now) }] as const;
    expect(activeEntitlements(grants, now)).toEqual([]);
  });

  it('reads ISO-string expiry dates', () => {
    expect(
      activeEntitlements([{ entitlement: 'ad_free', source: 'purchase', expiresAt: '2026-06-01T12:00:00.001Z' }], now),
    ).toEqual(['ad_free']);
    expect(
      activeEntitlements([{ entitlement: 'ad_free', source: 'purchase', expiresAt: '2026-06-01T12:00:00.000Z' }], now),
    ).toEqual([]);
  });

  it('gives one entitlement for duplicate grants from two sources', () => {
    const grants = [
      { entitlement: 'ad_free', source: 'admin', expiresAt: null },
      { entitlement: 'ad_free', source: 'purchase', expiresAt: '2027-01-01T00:00:00.000Z' },
    ] as const;
    expect(activeEntitlements(grants, now)).toEqual(['ad_free']);
  });
});

describe('hasEntitlement', () => {
  it('tells whether the entitlement is among the active ones', () => {
    expect(hasEntitlement(['ad_free'], 'ad_free')).toBe(true);
    expect(hasEntitlement([], 'ad_free')).toBe(false);
  });
});

describe('EntitlementGrantRequest', () => {
  it('defaults to a permanent grant', () => {
    expect(EntitlementGrantRequest.parse({ email: 'ana@example.com' })).toEqual({
      email: 'ana@example.com',
      expiresAt: null,
    });
  });

  it('trims the email', () => {
    expect(EntitlementGrantRequest.parse({ email: '  Ana@Example.com ' }).email).toBe('Ana@Example.com');
  });

  it('takes an ISO expiry date, even one in the past (the route checks the clock)', () => {
    expect(EntitlementGrantRequest.parse({ email: 'ana@example.com', expiresAt: '2020-01-01T00:00:00.000Z' })).toEqual({
      email: 'ana@example.com',
      expiresAt: '2020-01-01T00:00:00.000Z',
    });
  });

  it('rejects a bad email or a date that is not ISO', () => {
    expect(EntitlementGrantRequest.safeParse({ email: 'ana' }).success).toBe(false);
    expect(EntitlementGrantRequest.safeParse({ email: 'ana@example.com', expiresAt: 'tomorrow' }).success).toBe(false);
  });
});
