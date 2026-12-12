export type AdsSdkState = 'off' | 'idle' | 'initializing' | 'ready' | 'failed';

/** The part of `mobileAds()` the store uses. */
export type MobileAdsLike = { initialize(): Promise<unknown> };

export type AdsSdkDeps = {
  /** Whether this bundle has ads and this binary has the native module. */
  available: () => boolean;
  /** Loads the AdMob module; called only when `available()`, on the first `initialize()`. */
  load: () => MobileAdsLike;
  /** Reports an initialisation failure (no personal data). */
  report: (error: unknown) => void;
};

/**
 * The AdMob SDK lifecycle, without React Native: `ads-sdk.ts` supplies the native module
 * check, the lazy `require` and Sentry. `off` when the build or binary has no ads; otherwise
 * `idle` until `initialize()`, which runs `mobileAds().initialize()` once (concurrent calls
 * share it) and ends `ready`, or `failed` after reporting the error, when the next call
 * tries again.
 */
export function createAdsSdk({ available, load, report }: AdsSdkDeps) {
  let state: Exclude<AdsSdkState, 'off'> = 'idle';
  let running: Promise<void> | undefined;
  const listeners = new Set<() => void>();

  const set = (next: typeof state) => {
    state = next;
    for (const listener of listeners) listener();
  };

  return {
    state: (): AdsSdkState => (available() ? state : 'off'),
    initialize(): Promise<void> {
      if (!available() || state === 'ready') return Promise.resolve();
      running ??= (async () => {
        set('initializing');
        try {
          await load().initialize();
          set('ready');
        } catch (error) {
          report(error);
          set('failed');
        }
      })().finally(() => {
        running = undefined;
      });
      return running;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
