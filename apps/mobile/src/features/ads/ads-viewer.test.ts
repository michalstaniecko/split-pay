import { describe, expect, it } from 'vitest';
import { adsViewer } from './ads-viewer';

describe('adsViewer: who would see the ad', () => {
  it('is someone without an account when there is no session', () => {
    expect(adsViewer({ pending: false, userId: undefined }, undefined, undefined)).toEqual({
      kind: 'without-account',
    });
  });

  it('is unknown while the stored session is still being read', () => {
    expect(adsViewer({ pending: true, userId: undefined }, undefined, undefined)).toBeUndefined();
  });

  it("is a User with /me's entitlements once it has answered", () => {
    expect(adsViewer({ pending: false, userId: 'u1' }, { entitlements: [] }, ['ad_free'])).toEqual({
      kind: 'user',
      entitlements: [],
    });
  });

  it('is a User with the entitlements cached on this device until /me answers', () => {
    expect(adsViewer({ pending: false, userId: 'u1' }, undefined, ['ad_free'])).toEqual({
      kind: 'user',
      entitlements: ['ad_free'],
    });
  });

  it('is a User with unknown entitlements when neither /me nor the cache has them', () => {
    expect(adsViewer({ pending: false, userId: 'u1' }, undefined, undefined)).toEqual({
      kind: 'user',
      entitlements: undefined,
    });
  });
});
