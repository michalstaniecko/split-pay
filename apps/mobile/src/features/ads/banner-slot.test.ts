import { describe, expect, it } from 'vitest';
import { bannerSlot, type BannerSlotEvent, INITIAL_BANNER_SLOT, nextBannerRetryMs } from './banner-slot';

const after = (...events: BannerSlotEvent[]) => events.reduce(bannerSlot, INITIAL_BANNER_SLOT);

describe('nextBannerRetryMs', () => {
  it('backs off 30 s, 60 s, 120 s, then every 300 s', () => {
    expect([1, 2, 3, 4, 5, 12].map(nextBannerRetryMs)).toEqual([30_000, 60_000, 120_000, 300_000, 300_000, 300_000]);
  });
});

describe('bannerSlot', () => {
  it('starts collapsed, with no retry pending', () => {
    expect(INITIAL_BANNER_SLOT).toMatchObject({ height: 0, retryInMs: null });
  });

  it('shows at the height the ad reports once it loads', () => {
    expect(after({ type: 'loaded', height: 50 })).toMatchObject({ height: 50, retryInMs: null });
  });

  it('follows size changes of a loaded ad', () => {
    expect(after({ type: 'loaded', height: 50 }, { type: 'resized', height: 62 }).height).toBe(62);
  });

  it('ignores size reports while collapsed', () => {
    expect(after({ type: 'resized', height: 62 }).height).toBe(0);
  });

  it('stays collapsed after an error and waits 30 s before retrying', () => {
    expect(after({ type: 'failed' })).toMatchObject({ height: 0, retryInMs: 30_000 });
  });

  it('collapses again when a refresh of a shown ad fails', () => {
    expect(after({ type: 'loaded', height: 50 }, { type: 'failed' })).toMatchObject({ height: 0, retryInMs: 30_000 });
  });

  it('remounts the banner on retry and waits for its result before scheduling another', () => {
    const failed = after({ type: 'failed' });
    const retrying = bannerSlot(failed, { type: 'retry' });
    expect(retrying.request).not.toBe(failed.request);
    expect(retrying).toMatchObject({ height: 0, retryInMs: null });
  });

  it('backs off further with each consecutive failure', () => {
    const delays = [1, 2, 3, 4].map(
      (n) => after(...Array.from({ length: n }, (): BannerSlotEvent[] => [{ type: 'failed' }, { type: 'retry' }]).flat().slice(0, -1)).retryInMs,
    );
    expect(delays).toEqual([30_000, 60_000, 120_000, 300_000]);
  });

  it('starts the backoff over after a successful load', () => {
    expect(after({ type: 'failed' }, { type: 'retry' }, { type: 'loaded', height: 50 }, { type: 'failed' }).retryInMs).toBe(30_000);
  });
});
