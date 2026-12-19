import { z } from 'zod';

/**
 * An app version as `app.json` names it: `MAJOR.MINOR.PATCH`, digits only, no
 * leading zeros, no pre-release or build suffix (ADR-0033). The build number is
 * never a version.
 */
export const AppVersion = z
  .string()
  .trim()
  .regex(/^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/, 'expected MAJOR.MINOR.PATCH')
  .brand<'AppVersion'>();
export type AppVersion = z.output<typeof AppVersion>;

/** `value` as an `AppVersion`, or `null` when it is not `MAJOR.MINOR.PATCH`. */
export function parseAppVersion(value: string): AppVersion | null {
  const parsed = AppVersion.safeParse(value);
  return parsed.success ? parsed.data : null;
}

const parts = (version: AppVersion): number[] => version.split('.').map(Number);

/** Negative when `a` is older than `b`, zero when they are the same version, positive when newer. */
export function compareVersions(a: AppVersion, b: AppVersion): number {
  const [aParts, bParts] = [parts(a), parts(b)];
  for (let i = 0; i < aParts.length; i += 1) {
    const difference = aParts[i]! - bParts[i]!;
    if (difference !== 0) return difference;
  }
  return 0;
}

export const APP_PLATFORMS = ['ios', 'android', 'web'] as const;
export type AppPlatform = (typeof APP_PLATFORMS)[number];

export const isAppPlatform = (value: string): value is AppPlatform => (APP_PLATFORMS as readonly string[]).includes(value);

/**
 * Who sent a request (ADR-0033). `current`: no version headers (the web export,
 * scripts, tests), treated as the version the API was deployed with. `app`: a
 * build that named its platform and version.
 */
export type ClientVersion = { kind: 'current' } | { kind: 'app'; platform: AppPlatform; version: AppVersion };

/**
 * A platform and version as a `ClientVersion`: the API reads them from the
 * request headers, the app from its own build. Only a known platform with a
 * valid version names an app build; anything else is `current`.
 */
export function clientVersionOf(platform: string | undefined, version: string | undefined): ClientVersion {
  const parsedVersion = parseAppVersion(version ?? '');
  const trimmedPlatform = platform?.trim() ?? '';
  if (!parsedVersion || !isAppPlatform(trimmedPlatform)) return { kind: 'current' };
  return { kind: 'app', platform: trimmedPlatform, version: parsedVersion };
}

/** The oldest version each store build may be to use the API (`GET /app-config`). The web is never gated. */
export const MinSupported = z.object({ ios: AppVersion, android: AppVersion });
export type MinSupported = z.output<typeof MinSupported>;

/** True when `client` is a store build older than the minimum for its platform. */
export function requiresUpdate(client: ClientVersion, minSupported: MinSupported): boolean {
  if (client.kind === 'current' || client.platform === 'web') return false;
  return compareVersions(client.version, minSupported[client.platform]) < 0;
}

/**
 * `GET /app-config`: what the app reads on start, before and without signing in.
 * `notices` are filled in by #239; until then always empty.
 */
export const AppConfig = z.object({
  minSupported: MinSupported,
  notices: z.array(z.unknown()),
});
export type AppConfig = z.output<typeof AppConfig>;
