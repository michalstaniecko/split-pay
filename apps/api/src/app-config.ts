import { type AppVersion, type MinSupported, parseAppVersion } from '@split-pay/shared';

const NO_MINIMUM = parseAppVersion('0.0.0')!;

/** Every version is supported: the default when `MIN_APP_VERSION_*` is unset. */
export const everyVersionSupported: MinSupported = { ios: NO_MINIMUM, android: NO_MINIMUM };

/**
 * `MIN_APP_VERSION_IOS` + `MIN_APP_VERSION_ANDROID` (ADR-0033): the oldest app
 * version each store build may be. Unset or empty = no minimum for that
 * platform. Throws, naming the variable, on a value that is not `MAJOR.MINOR.PATCH`.
 */
export function minSupportedFromEnv(env: Record<string, string | undefined>): MinSupported {
  const read = (name: string): AppVersion => {
    const value = env[name]?.trim();
    if (!value) return NO_MINIMUM;
    const version = parseAppVersion(value);
    if (!version) throw new Error(`${name} must be a version like 1.2.0 (MAJOR.MINOR.PATCH)`);
    return version;
  };
  return { ios: read('MIN_APP_VERSION_IOS'), android: read('MIN_APP_VERSION_ANDROID') };
}
