/**
 * Feature flags: switches the API serves so features (ads, paid features) can
 * be turned on without a new app build. Every flag defaults to off, and an app
 * that cannot reach the API runs with the defaults or its last cached copy.
 */
export interface FeatureFlags {
  /**
   * AdMob ads: a remote kill switch, one of the three inputs to `shouldShowAds`
   * with the build switch and the viewer (docs/adr/0027-ads-via-admob-with-entitlements.md).
   */
  ads: boolean;
  /**
   * Reading receipt lines with a vision model (ADR-0036). Not set by hand: the
   * API turns it on when it has a receipt reader.
   */
  receiptReading: boolean;
  /**
   * Checking with a vision model that a receipt photo shows a receipt
   * (ADR-0038): the app asks for consent first. Set by the API, like `receiptReading`.
   */
  receiptCheck: boolean;
  /**
   * Premium features need premium access (ADR-0037); off, everyone has them. Not
   * set by hand: the API turns it on when it can check purchases.
   */
  premium: boolean;
}

export const defaultFeatureFlags: Readonly<FeatureFlags> = Object.freeze({
  ads: false,
  receiptReading: false,
  receiptCheck: false,
  premium: false,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Lays `override` (untrusted: an API response, a cached copy, server config)
 * over `base`. Only flags this build knows are taken, and only with a value of
 * the right type — anything else keeps the base value.
 */
export function mergeFeatureFlags(override: unknown, base: FeatureFlags = defaultFeatureFlags): FeatureFlags {
  const merged: FeatureFlags = { ...base };
  if (!isRecord(override)) return merged;
  for (const key of Object.keys(base) as (keyof FeatureFlags)[]) {
    const value = override[key];
    if (typeof value === typeof base[key]) merged[key] = value as FeatureFlags[typeof key];
  }
  return merged;
}

/** Flags from a JSON config value (e.g. the API's `FEATURE_FLAGS` env var); defaults if missing or invalid. */
export function parseFeatureFlagsJson(json: string | undefined): FeatureFlags {
  if (!json) return mergeFeatureFlags(undefined);
  try {
    return mergeFeatureFlags(JSON.parse(json));
  } catch {
    return mergeFeatureFlags(undefined);
  }
}
