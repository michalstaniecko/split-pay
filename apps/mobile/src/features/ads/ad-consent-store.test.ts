import { describe, expect, it, vi } from 'vitest';
import { type AdsConsentInfoLike, type AdsConsentLike, createAdConsent } from './ad-consent-store';

const info = (canRequestAds: boolean, privacyOptions: 'REQUIRED' | 'NOT_REQUIRED' | 'UNKNOWN' = 'NOT_REQUIRED') =>
  ({ canRequestAds, privacyOptionsRequirementStatus: privacyOptions }) satisfies AdsConsentInfoLike;

function setup(consent: Partial<AdsConsentLike> = {}) {
  let now = 0;
  const native: AdsConsentLike = {
    gatherConsent: vi.fn(() => Promise.resolve(info(true))),
    getConsentInfo: vi.fn(() => Promise.resolve(info(false))),
    showPrivacyOptionsForm: vi.fn(() => Promise.resolve(info(true))),
    ...consent,
  };
  const initialize = vi.fn(() => Promise.resolve());
  const report = vi.fn();
  const store = createAdConsent({ consent: () => native, initialize, report, now: () => now });
  return { store, native, initialize, report, advance: (ms: number) => (now += ms) };
}

describe('ad consent: who is asked', () => {
  it('never gathers consent or initialises ads for someone not allowed ads (ad-free user, ads-off build)', async () => {
    const { store, native, initialize } = setup();

    await store.update({ allowed: false, trigger: 'allowed' });
    await store.update({ allowed: false, trigger: 'foreground' });

    expect(native.gatherConsent).not.toHaveBeenCalled();
    expect(native.showPrivacyOptionsForm).not.toHaveBeenCalled();
    expect(initialize).not.toHaveBeenCalled();
  });

  it('does nothing when the AdMob module is not there', async () => {
    const initialize = vi.fn();
    const store = createAdConsent({ consent: () => undefined, initialize, report: vi.fn(), now: () => 0 });

    await store.update({ allowed: true, trigger: 'allowed' });

    expect(initialize).not.toHaveBeenCalled();
    expect(store.snapshot()).toEqual({ canRequestAds: false, privacyOptionsRequired: false });
  });
});

describe('ad consent: gathering', () => {
  it('gathers once per launch and initialises the SDK when ads may be requested', async () => {
    const { store, native, initialize } = setup();

    await store.update({ allowed: true, trigger: 'allowed' });
    await store.update({ allowed: true, trigger: 'allowed' });
    await store.update({ allowed: true, trigger: 'foreground' });

    expect(native.gatherConsent).toHaveBeenCalledTimes(1);
    expect(initialize).toHaveBeenCalled();
    expect(store.snapshot().canRequestAds).toBe(true);
  });

  it('retries initialising the SDK on the next foreground once consent is settled', async () => {
    const { store, native, initialize } = setup();

    await store.update({ allowed: true, trigger: 'allowed' });
    expect(initialize).toHaveBeenCalledTimes(1);
    await store.update({ allowed: true, trigger: 'foreground' });

    expect(native.gatherConsent).toHaveBeenCalledTimes(1);
    expect(initialize).toHaveBeenCalledTimes(2);
  });

  it('does not initialise the SDK on a foreground when consent does not allow requests', async () => {
    const { store, initialize } = setup({ gatherConsent: vi.fn(() => Promise.resolve(info(false))) });

    await store.update({ allowed: true, trigger: 'allowed' });
    await store.update({ allowed: true, trigger: 'foreground' });

    expect(initialize).not.toHaveBeenCalled();
  });

  it('leaves the SDK alone when consent does not allow requests', async () => {
    const { store, initialize } = setup({ gatherConsent: vi.fn(() => Promise.resolve(info(false))) });

    await store.update({ allowed: true, trigger: 'allowed' });

    expect(initialize).not.toHaveBeenCalled();
    expect(store.snapshot().canRequestAds).toBe(false);
  });
});

describe('ad consent: failures', () => {
  it("reports the failure and initialises anyway when an earlier launch's consent still allows requests", async () => {
    const error = new Error('offline');
    const { store, initialize, report } = setup({
      gatherConsent: vi.fn(() => Promise.reject(error)),
      getConsentInfo: vi.fn(() => Promise.resolve(info(true))),
    });

    await store.update({ allowed: true, trigger: 'allowed' });

    expect(report).toHaveBeenCalledWith(error, 'gather');
    expect(initialize).toHaveBeenCalledTimes(1);
    expect(store.snapshot().canRequestAds).toBe(true);
  });

  it('keeps ads off when the cached consent does not allow requests either', async () => {
    const { store, initialize } = setup({ gatherConsent: vi.fn(() => Promise.reject(new Error('UMP'))) });

    await store.update({ allowed: true, trigger: 'allowed' });

    expect(initialize).not.toHaveBeenCalled();
    expect(store.snapshot().canRequestAds).toBe(false);
  });

  it('retries on the next foreground, at most once per 60 s', async () => {
    const gatherConsent = vi
      .fn<AdsConsentLike['gatherConsent']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(info(true));
    const { store, initialize, advance } = setup({ gatherConsent });

    await store.update({ allowed: true, trigger: 'allowed' });
    advance(30_000);
    await store.update({ allowed: true, trigger: 'foreground' });
    expect(gatherConsent).toHaveBeenCalledTimes(1);

    advance(30_000);
    await store.update({ allowed: true, trigger: 'foreground' });
    expect(gatherConsent).toHaveBeenCalledTimes(2);

    advance(60_000);
    await store.update({ allowed: true, trigger: 'foreground' });
    expect(gatherConsent).toHaveBeenCalledTimes(3);
    expect(initialize).toHaveBeenCalledTimes(1);
  });
});

describe('ad consent: privacy options', () => {
  it('are required only when UMP says so', async () => {
    const { store } = setup({ gatherConsent: vi.fn(() => Promise.resolve(info(true, 'REQUIRED'))) });
    expect(store.snapshot().privacyOptionsRequired).toBe(false);

    await store.update({ allowed: true, trigger: 'allowed' });

    expect(store.snapshot().privacyOptionsRequired).toBe(true);
  });

  it('notifies subscribers when what UMP reports changes', async () => {
    const { store } = setup({ gatherConsent: vi.fn(() => Promise.resolve(info(true, 'REQUIRED'))) });
    const listener = vi.fn();
    store.subscribe(listener);

    await store.update({ allowed: true, trigger: 'allowed' });

    expect(listener).toHaveBeenCalled();
  });

  it('re-reads consent after the form closes, and stops new requests when it was withdrawn', async () => {
    const getConsentInfo = vi.fn(() => Promise.resolve(info(false, 'REQUIRED')));
    const { store, native, initialize } = setup({
      gatherConsent: vi.fn(() => Promise.resolve(info(true, 'REQUIRED'))),
      getConsentInfo,
    });
    await store.update({ allowed: true, trigger: 'allowed' });

    await store.openPrivacyOptions();

    expect(native.showPrivacyOptionsForm).toHaveBeenCalledTimes(1);
    expect(getConsentInfo).toHaveBeenCalled();
    expect(store.snapshot()).toEqual({ canRequestAds: false, privacyOptionsRequired: true });
    expect(initialize).toHaveBeenCalledTimes(1);
  });

  it('initialises the SDK when consent given in the form allows requests', async () => {
    const { store, initialize } = setup({
      gatherConsent: vi.fn(() => Promise.resolve(info(false, 'REQUIRED'))),
      getConsentInfo: vi.fn(() => Promise.resolve(info(true, 'REQUIRED'))),
    });
    await store.update({ allowed: true, trigger: 'allowed' });

    await store.openPrivacyOptions();

    expect(initialize).toHaveBeenCalledTimes(1);
  });

  it('reports a form that fails to open and keeps what it knew', async () => {
    const error = new Error('form');
    const { store, report } = setup({
      gatherConsent: vi.fn(() => Promise.resolve(info(true, 'REQUIRED'))),
      showPrivacyOptionsForm: vi.fn(() => Promise.reject(error)),
    });
    await store.update({ allowed: true, trigger: 'allowed' });

    await expect(store.openPrivacyOptions()).resolves.toBeUndefined();

    expect(report).toHaveBeenCalledWith(error, 'privacy-options');
    expect(store.snapshot()).toEqual({ canRequestAds: true, privacyOptionsRequired: true });
  });
});
