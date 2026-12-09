/** No ads on the web (#137): no consent, never a privacy-options entry. */
export function AdConsentGate(_props: { enabled: boolean }): null {
  return null;
}

export function useAdsCanRequest(): boolean {
  return false;
}

const NONE = { required: false, open: (): Promise<void> => Promise.resolve() };

export function usePrivacyOptions(): { required: boolean; open(): Promise<void> } {
  return NONE;
}
