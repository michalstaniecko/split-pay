import { describe, expect, it } from 'vitest';
import { type AdsViewer, shouldShowAds } from './ads';

const on = { ads: true };
const off = { ads: false };
const viewers: AdsViewer[] = [
  { kind: 'without-account' },
  { kind: 'user', entitlements: [] },
  { kind: 'user', entitlements: ['ad_free'] },
  { kind: 'user', entitlements: undefined },
];

describe('shouldShowAds', () => {
  it('shows ads to people without an account', () => {
    expect(shouldShowAds({ buildEnabled: true, flags: on, viewer: { kind: 'without-account' } })).toBe(true);
  });

  it('never shows ads in a build without them, whatever the rest', () => {
    for (const flags of [on, off]) {
      for (const viewer of viewers) {
        expect(shouldShowAds({ buildEnabled: false, flags, viewer })).toBe(false);
      }
    }
  });

  it('never shows ads while the ads flag is off', () => {
    for (const viewer of viewers) {
      expect(shouldShowAds({ buildEnabled: true, flags: off, viewer })).toBe(false);
    }
  });

  it('shows ads to a User without ad-free', () => {
    expect(shouldShowAds({ buildEnabled: true, flags: on, viewer: { kind: 'user', entitlements: [] } })).toBe(true);
  });

  it('shows no ads to an ad-free user', () => {
    expect(shouldShowAds({ buildEnabled: true, flags: on, viewer: { kind: 'user', entitlements: ['ad_free'] } })).toBe(
      false,
    );
  });

  it('shows no ads to a User with premium access (ADR-0037)', () => {
    expect(shouldShowAds({ buildEnabled: true, flags: on, viewer: { kind: 'user', entitlements: ['premium'] } })).toBe(
      false,
    );
  });

  it('shows no ads to a User whose entitlements are still unknown', () => {
    expect(shouldShowAds({ buildEnabled: true, flags: on, viewer: { kind: 'user', entitlements: undefined } })).toBe(
      false,
    );
  });
});
