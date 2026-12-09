/** How long after a failed attempt consent may be gathered again. */
export const CONSENT_RETRY_MS = 60_000;

/** This launch's consent gathering: not started, in progress, done, or failed at `lastAttemptAt`. */
export type ConsentAttempts =
  | { status: 'idle' }
  | { status: 'running' | 'gathered' | 'failed'; lastAttemptAt: number };

/**
 * Whether to run UMP's `gatherConsent()` now (#137). Only while ads are allowed for this
 * person; once per launch as soon as they are; after a failure, again when the app comes to
 * the foreground, at most once per `CONSENT_RETRY_MS`. A new launch starts `idle`.
 */
export function shouldGatherConsent(
  attempts: ConsentAttempts,
  { allowed, trigger, now }: { allowed: boolean; trigger: 'allowed' | 'foreground'; now: number },
): boolean {
  if (!allowed) return false;
  switch (attempts.status) {
    case 'idle':
      return true;
    case 'failed':
      return trigger === 'foreground' && now - attempts.lastAttemptAt >= CONSENT_RETRY_MS;
    default:
      return false;
  }
}
