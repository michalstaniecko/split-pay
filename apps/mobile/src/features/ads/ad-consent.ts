import * as Sentry from '@sentry/react-native';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { createAdConsent } from './ad-consent-store';
import { adsSdk } from './ads-sdk';
import { useAdsAllowed } from './use-ads-allowed';

/** UMP's errors carry no personal data; tagged so they can be found among other reports. */
const consent = createAdConsent({
  consent: adsSdk.consent,
  initialize: adsSdk.initialize,
  report: (error, step) => Sentry.captureException(error, { tags: { feature: 'ads', step: `consent:${step}` } }),
  now: Date.now,
});

/**
 * Gathers Google UMP consent in the background (#137), mounted once in the root layout.
 * Runs only after the first render and only while ads are allowed for this person in the
 * app proper (`enabled`: not on sign-in or "Konto zablokowane"), so it never delays the
 * splash screen or navigation, and an ad-free user or an ads-off build never sees a form.
 * After a failure it retries when the app comes to the foreground (at most once per 60 s).
 */
export function AdConsentGate({ enabled }: { enabled: boolean }): null {
  const allowed = useAdsAllowed() && enabled;
  useEffect(() => {
    void consent.update({ allowed, trigger: 'allowed' });
    if (!allowed) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void consent.update({ allowed: true, trigger: 'foreground' });
    });
    return () => subscription.remove();
  }, [allowed]);
  return null;
}

/** Whether UMP's consent allows ad requests now; false until known, and after it is withdrawn. */
export function useAdsCanRequest(): boolean {
  return useSyncExternalStore(consent.subscribe, () => consent.snapshot().canRequestAds);
}

/**
 * The "Ustawienia prywatności reklam" entry (#137): `required` when UMP says the privacy
 * options must be reachable; `open()` shows its form and re-reads consent afterwards.
 */
export function usePrivacyOptions(): { required: boolean; open(): Promise<void> } {
  const required = useSyncExternalStore(consent.subscribe, () => consent.snapshot().privacyOptionsRequired);
  return useMemo(() => ({ required, open: consent.openPrivacyOptions }), [required]);
}
