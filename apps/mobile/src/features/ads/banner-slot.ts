/** Waits before the banner's retries after consecutive failures: 30 s, 60 s, 120 s, then every 300 s. */
const RETRY_MS = [30_000, 60_000, 120_000, 300_000];

/** How long to wait before requesting a banner again after `attempt` consecutive failures (1 = the first). */
export function nextBannerRetryMs(attempt: number): number {
  return RETRY_MS[Math.min(Math.max(attempt, 1), RETRY_MS.length) - 1];
}

/**
 * The inbox banner's slot (#138). `height` is 0 (collapsed) until the ad loads, so there is
 * never an empty box. `request` keys the banner: a new value remounts it, which asks AdMob
 * for a new ad. `retryInMs` is set after a failure until the retry starts.
 */
export type BannerSlot = {
  request: number;
  height: number;
  failures: number;
  retryInMs: number | null;
};

export type BannerSlotEvent =
  | { type: 'loaded'; height: number }
  | { type: 'resized'; height: number }
  | { type: 'failed' }
  | { type: 'retry' };

export const INITIAL_BANNER_SLOT: BannerSlot = { request: 0, height: 0, failures: 0, retryInMs: null };

export function bannerSlot(slot: BannerSlot, event: BannerSlotEvent): BannerSlot {
  switch (event.type) {
    case 'loaded':
      return { ...slot, height: event.height, failures: 0, retryInMs: null };
    case 'resized':
      return slot.height > 0 ? { ...slot, height: event.height } : slot;
    case 'failed': {
      const failures = slot.failures + 1;
      return { ...slot, height: 0, failures, retryInMs: nextBannerRetryMs(failures) };
    }
    case 'retry':
      return { ...slot, request: slot.request + 1, retryInMs: null };
  }
}
