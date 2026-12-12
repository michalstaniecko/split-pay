import { type ConsentAttempts, shouldGatherConsent } from './consent-gate';

/** The part of UMP's `AdsConsentInfo` used here. */
export type AdsConsentInfoLike = {
  canRequestAds: boolean;
  /** `AdsConsentPrivacyOptionsRequirementStatus`, as literals: the enum's module is loaded lazily. */
  privacyOptionsRequirementStatus: 'REQUIRED' | 'NOT_REQUIRED' | 'UNKNOWN';
};

/** The part of `AdsConsent` (`react-native-google-mobile-ads`) used here. */
export type AdsConsentLike = {
  gatherConsent(): Promise<AdsConsentInfoLike>;
  getConsentInfo(): Promise<AdsConsentInfoLike>;
  showPrivacyOptionsForm(): Promise<AdsConsentInfoLike>;
};

/** What UMP last reported: whether ads may be requested, and whether to offer privacy options. */
export type AdConsentSnapshot = { canRequestAds: boolean; privacyOptionsRequired: boolean };

export type AdConsentDeps = {
  /** UMP, or `undefined` when the build or binary has no ads. */
  consent: () => AdsConsentLike | undefined;
  /** Initialises the AdMob SDK (`adsSdk.initialize`, idempotent and never rejects). */
  initialize: () => Promise<void>;
  /** Reports a failure (no personal data). */
  report: (error: unknown, step: 'gather' | 'consent-info' | 'privacy-options') => void;
  now: () => number;
};

const UNKNOWN: AdConsentSnapshot = { canRequestAds: false, privacyOptionsRequired: false };

/**
 * Google UMP consent for one launch (#137), without React Native: `ad-consent.ts` supplies
 * the native module, the SDK and Sentry. `update()` gathers consent when
 * `shouldGatherConsent` says so and initialises the SDK once requests are allowed; on a
 * failure it reports it and falls back to the consent cached from an earlier launch.
 */
export function createAdConsent({ consent, initialize, report, now }: AdConsentDeps) {
  let attempts: ConsentAttempts = { status: 'idle' };
  let snapshot = UNKNOWN;
  const listeners = new Set<() => void>();

  const apply = async (info: AdsConsentInfoLike) => {
    const next = {
      canRequestAds: info.canRequestAds,
      privacyOptionsRequired: info.privacyOptionsRequirementStatus === 'REQUIRED',
    };
    if (next.canRequestAds !== snapshot.canRequestAds || next.privacyOptionsRequired !== snapshot.privacyOptionsRequired) {
      snapshot = next;
      for (const listener of listeners) listener();
    }
    // Withdrawn consent: no new requests, and the SDK is not initialised again.
    if (next.canRequestAds) await initialize();
  };

  /** The consent stored by an earlier launch, for when gathering fails. */
  const applyCached = async (ump: AdsConsentLike) => {
    try {
      await apply(await ump.getConsentInfo());
    } catch (error) {
      report(error, 'consent-info');
    }
  };

  return {
    snapshot: (): AdConsentSnapshot => snapshot,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Called when whether ads are allowed changes, and when the app comes to the foreground. */
    async update({ allowed, trigger }: { allowed: boolean; trigger: 'allowed' | 'foreground' }): Promise<void> {
      if (!shouldGatherConsent(attempts, { allowed, trigger, now: now() })) {
        // Consent is settled for this launch, but a failed SDK initialisation is retried on
        // the next foreground (#136); `initialize` does nothing once the SDK is ready.
        if (allowed && trigger === 'foreground' && snapshot.canRequestAds) await initialize();
        return;
      }
      const ump = consent();
      if (!ump) return;
      const lastAttemptAt = now();
      attempts = { status: 'running', lastAttemptAt };
      let gathered: AdsConsentInfoLike;
      try {
        gathered = await ump.gatherConsent();
      } catch (error) {
        report(error, 'gather');
        attempts = { status: 'failed', lastAttemptAt };
        await applyCached(ump);
        return;
      }
      attempts = { status: 'gathered', lastAttemptAt };
      await apply(gathered);
    },
    /** Shows UMP's privacy options form, then re-reads consent. */
    async openPrivacyOptions(): Promise<void> {
      const ump = consent();
      if (!ump) return;
      try {
        await ump.showPrivacyOptionsForm();
      } catch (error) {
        report(error, 'privacy-options');
        return;
      }
      await applyCached(ump);
    },
  };
}

export type AdConsent = ReturnType<typeof createAdConsent>;
