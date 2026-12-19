import { QueryClient, QueryClientProvider, QueryObserver } from '@tanstack/react-query';
import { createRequire } from 'node:module';
import { createElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// An Android build reading /app-config from a fake API, with an in-memory device storage
// that outlives a restart (`vi.resetModules`) and an update (a new `device.version`).
const device = vi.hoisted(() => ({
  version: '1.4.0',
  online: true,
  served: {} as unknown,
  storage: new Map<string, string>(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-constants', () => ({
  default: {
    expoConfig: {
      get version() {
        return device.version;
      },
    },
  },
}));
vi.mock('@/lib/device-storage', () => ({
  deviceStorage: {
    getItem: (key: string) => device.storage.get(key) ?? null,
    setItem: (key: string, value: string) => void device.storage.set(key, value),
  },
}));
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@split-pay/api/client');
  return {
    api: createApiClient('http://api.test', {
      fetch: async () => {
        if (!device.online) throw new TypeError('Network request failed');
        return Response.json(device.served);
      },
    }),
  };
});

// The app has no @types/react-dom; only `renderToString` is used.
const { renderToString } = createRequire(import.meta.url)('react-dom/server') as {
  renderToString: (element: ReactElement) => string;
};

const everyVersion = { ios: '0.0.0', android: '0.0.0' };
const updatePrompt = {
  id: '5f0c6a4e-1b7a-4c1e-9a43-2f6f2d1f3b10',
  maxVersion: '1.4.0',
  platforms: ['android'],
  presentation: 'banner',
  dismissible: true,
  action: 'store',
  text: { en: { title: 'A new version is available', body: 'Update to get the latest fixes.' } },
};

/** Starts the app (fresh modules, empty query cache) and lets it read /app-config. */
async function start() {
  vi.resetModules();
  const { appConfigQuery } = await import('./app-config-query');
  const { useUpdateRequired } = await import('./update-required');
  const client = new QueryClient();
  const query = appConfigQuery();
  // What the root layout routes to.
  const RootArea = () => (useUpdateRequired() ? 'update-required' : 'app');
  const updateRequired = () =>
    renderToString(createElement(QueryClientProvider, { client }, createElement(RootArea))) === 'update-required';
  const checkAgain = () => client.fetchQuery({ ...query, staleTime: 0 }).catch(() => undefined);
  // What a screen reading the query gets on its first render, before the API answers.
  const shownBeforeFetch = new QueryObserver(client, { ...query, enabled: false }).getCurrentResult().data;
  const updateRequiredBeforeFetch = updateRequired();
  await checkAgain();
  return {
    shownBeforeFetch,
    updateRequiredBeforeFetch,
    checkAgain,
    notices: () => (client.getQueryData(query.queryKey)?.notices ?? []).map((notice) => notice.id),
    updateRequired,
  };
}

beforeEach(() => {
  Object.assign(device, { version: '1.4.0', online: true, served: {} });
  device.storage.clear();
});

describe('appConfigQuery (the start-up check)', () => {
  const startWith = async (minSupported: { ios: string; android: string }) => {
    device.served = { minSupported, notices: [] };
    return (await start()).updateRequired();
  };

  it("asks for an update when this platform's minimum is above this build", async () => {
    expect(await startWith({ ios: '1.0.0', android: '1.5.0' })).toBe(true);
  });

  it('lets this build run at or above the minimum', async () => {
    expect(await startWith({ ios: '1.0.0', android: '1.4.0' })).toBe(false);
    expect(await startWith({ ios: '1.0.0', android: '1.3.9' })).toBe(false);
  });

  it("ignores the other platform's minimum", async () => {
    expect(await startWith({ ios: '9.0.0', android: '1.0.0' })).toBe(false);
  });

  it('lets this build back in on the next answer once the minimum is lowered', async () => {
    device.served = { minSupported: { ios: '1.0.0', android: '1.5.0' }, notices: [] };
    const app = await start();
    expect(app.updateRequired()).toBe(true);

    device.served = { minSupported: everyVersion, notices: [] };
    await app.checkAgain();
    expect(app.updateRequired()).toBe(false);
  });

  it('keeps the update screen after a 426, whatever the minimum says, until a restart', async () => {
    device.served = { minSupported: everyVersion, notices: [] };
    const app = await start();
    const { fetchWatchingForUpdateRequired } = await import('./refused-by-api');
    vi.stubGlobal('fetch', async () => new Response(null, { status: 426 }));
    await fetchWatchingForUpdateRequired('http://api.test/groups');
    vi.unstubAllGlobals();

    await app.checkAgain();
    expect(app.updateRequired()).toBe(true);
    expect((await start()).updateRequired()).toBe(false);
  });
});

describe('appConfigQuery (the copy kept on the device)', () => {
  it('shows the last notices again after a restart without network', async () => {
    device.served = { minSupported: everyVersion, notices: [updatePrompt] };
    expect((await start()).notices()).toEqual([updatePrompt.id]);

    device.online = false;
    expect((await start()).notices()).toEqual([updatePrompt.id]);
  });

  it('does not show a cached update prompt after the app is updated', async () => {
    device.served = { minSupported: everyVersion, notices: [updatePrompt] };
    await start();

    device.version = '1.5.0';
    device.online = false;
    const updated = await start();
    expect(updated.shownBeforeFetch).toBeUndefined();
    expect(updated.notices()).toEqual([]);
  });

  it('shows the update screen at once, offline, when this build was told it is below the minimum', async () => {
    device.served = { minSupported: { ios: '1.0.0', android: '1.5.0' }, notices: [] };
    await start();

    device.online = false;
    const offline = await start();
    expect(offline.updateRequiredBeforeFetch).toBe(true);
    expect(offline.updateRequired()).toBe(true);

    device.version = '1.5.0';
    expect((await start()).updateRequired()).toBe(false);
  });

  it('leaves the update screen on the start whose answer lowered the minimum below this build', async () => {
    device.served = { minSupported: { ios: '1.0.0', android: '1.5.0' }, notices: [] };
    await start();

    device.served = { minSupported: everyVersion, notices: [] };
    const restarted = await start();
    expect(restarted.updateRequiredBeforeFetch).toBe(true);
    expect(restarted.updateRequired()).toBe(false);
  });

  it('ignores a copy that does not parse', async () => {
    device.storage.set('app-config', '{not json');
    device.online = false;
    expect((await start()).notices()).toEqual([]);
  });
});
