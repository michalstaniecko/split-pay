import { describe, expect, it, vi } from 'vitest';
import { createAdsSdk } from './ads-sdk-store';

const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('ads SDK: a build or binary without ads', () => {
  it('stays off and never loads the AdMob module', async () => {
    const load = vi.fn();
    const sdk = createAdsSdk({ available: () => false, load, report: vi.fn() });

    expect(sdk.state()).toBe('off');
    await sdk.initialize();
    expect(sdk.state()).toBe('off');
    expect(load).not.toHaveBeenCalled();
  });
});

describe('ads SDK: initialising', () => {
  it('starts idle and initialises nothing until asked', () => {
    const load = vi.fn();
    const sdk = createAdsSdk({ available: () => true, load, report: vi.fn() });

    expect(sdk.state()).toBe('idle');
    expect(load).not.toHaveBeenCalled();
  });

  it('initialises the SDK once however often it is asked, and becomes ready', async () => {
    const pending = deferred();
    const initialize = vi.fn(() => pending.promise);
    const sdk = createAdsSdk({ available: () => true, load: () => ({ initialize }), report: vi.fn() });

    const first = sdk.initialize();
    const second = sdk.initialize();
    expect(sdk.state()).toBe('initializing');
    pending.resolve();
    await Promise.all([first, second]);

    expect(sdk.state()).toBe('ready');
    await sdk.initialize();
    expect(initialize).toHaveBeenCalledTimes(1);
  });
});

describe('ads SDK: failures', () => {
  it('reports a failed initialisation, becomes failed, and initialises again on the next request', async () => {
    const error = new Error('network');
    const initialize = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce(undefined);
    const report = vi.fn();
    const sdk = createAdsSdk({ available: () => true, load: () => ({ initialize }), report });

    await expect(sdk.initialize()).resolves.toBeUndefined();
    expect(sdk.state()).toBe('failed');
    expect(report).toHaveBeenCalledWith(error);

    await sdk.initialize();
    expect(sdk.state()).toBe('ready');
    expect(initialize).toHaveBeenCalledTimes(2);
  });

  it('treats a module that fails to load as a failed initialisation, and loads it again on the next request', async () => {
    const report = vi.fn();
    const load = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('no native module');
      })
      .mockReturnValueOnce({ initialize: () => Promise.resolve() });
    const sdk = createAdsSdk({ available: () => true, load, report });

    await sdk.initialize();
    expect(sdk.state()).toBe('failed');
    expect(report).toHaveBeenCalledTimes(1);

    await sdk.initialize();
    expect(sdk.state()).toBe('ready');
  });
});

describe('ads SDK: subscribers', () => {
  it('notifies subscribers of every state change until they unsubscribe', async () => {
    const initialize = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(undefined);
    const sdk = createAdsSdk({ available: () => true, load: () => ({ initialize }), report: vi.fn() });
    const seen: string[] = [];
    const unsubscribe = sdk.subscribe(() => seen.push(sdk.state()));

    await sdk.initialize();
    unsubscribe();
    await sdk.initialize();

    expect(seen).toEqual(['initializing', 'failed']);
    expect(sdk.state()).toBe('ready');
  });
});
