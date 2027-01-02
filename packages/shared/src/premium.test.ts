import { describe, expect, it } from 'vitest';
import type { EntitlementGrant, EntitlementSource } from './entitlements';
import { mayUseFeature, premiumStatus, premiumTrialEnd } from './premium';

const now = new Date('2027-01-10T12:00:00.000Z');
const later = '2027-01-20T12:00:00.000Z';
const earlier = '2027-01-09T12:00:00.000Z';
const premium = (source: EntitlementSource, expiresAt: string | null): EntitlementGrant => ({
  entitlement: 'premium',
  source,
  expiresAt,
});

describe('mayUseFeature', () => {
  it('needs premium access only while premium is on', () => {
    expect(mayUseFeature('receipt_reading', { flags: { premium: false }, entitlements: [] })).toBe(true);
    expect(mayUseFeature('receipt_reading', { flags: { premium: true }, entitlements: [] })).toBe(false);
    expect(mayUseFeature('receipt_reading', { flags: { premium: true }, entitlements: ['ad_free'] })).toBe(false);
    expect(mayUseFeature('receipt_reading', { flags: { premium: true }, entitlements: ['premium'] })).toBe(true);
  });
});

describe('premiumTrialEnd', () => {
  it('is 14 days after the start', () => {
    expect(premiumTrialEnd(new Date('2027-01-25T08:30:00.000Z')).toISOString()).toBe('2027-02-08T08:30:00.000Z');
  });
});

describe('premiumStatus', () => {
  it('offers the trial to someone who never had it', () => {
    expect(premiumStatus([], now)).toEqual({ access: 'none', endsAt: null, trialAvailable: true });
    expect(premiumStatus([{ entitlement: 'ad_free', source: 'admin', expiresAt: null }], now)).toEqual({
      access: 'none',
      endsAt: null,
      trialAvailable: true,
    });
  });

  it('tells when a running trial ends, and never offers a second one', () => {
    expect(premiumStatus([premium('trial', later)], now)).toEqual({ access: 'trial', endsAt: later, trialAvailable: false });
    expect(premiumStatus([premium('trial', earlier)], now)).toEqual({ access: 'none', endsAt: null, trialAvailable: false });
  });

  it('puts a purchase before the trial it ended', () => {
    expect(premiumStatus([premium('trial', later), premium('purchase', null)], now)).toEqual({
      access: 'purchased',
      endsAt: null,
      trialAvailable: false,
    });
  });

  it('names a purchase rather than an admin grant when both never end', () => {
    expect(premiumStatus([premium('admin', null), premium('purchase', null)], now).access).toBe('purchased');
  });

  it('goes by the grant that lasts longest', () => {
    expect(premiumStatus([premium('admin', '2027-01-12T00:00:00.000Z'), premium('trial', later)], now)).toMatchObject({
      access: 'trial',
      endsAt: later,
    });
  });
});
