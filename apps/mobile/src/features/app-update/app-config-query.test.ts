import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRequire } from 'node:module';
import { createElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// An Android build 1.4.0 reading /app-config from a fake API.
const served = vi.hoisted(() => ({ config: {} as unknown }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.4.0' } } }));
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@split-pay/api/client');
  return { api: createApiClient('http://api.test', { fetch: async () => Response.json(served.config) }) };
});

// The app has no @types/react-dom; only `renderToString` is used.
const { renderToString } = createRequire(import.meta.url)('react-dom/server') as {
  renderToString: (element: ReactElement) => string;
};

const serve = (minSupported: { ios: string; android: string }) => {
  served.config = { minSupported, notices: [] };
};

/** Starts the app (fresh modules, empty query cache) and lets it read /app-config. */
async function start() {
  vi.resetModules();
  const { appConfigQuery } = await import('./app-config-query');
  const { useUpdateRequired } = await import('./update-required');
  const client = new QueryClient();
  // What the root layout routes to.
  const RootArea = () => (useUpdateRequired() ? 'update-required' : 'app');
  const checkAgain = () => client.fetchQuery({ ...appConfigQuery(), staleTime: 0 });
  await checkAgain();
  return {
    checkAgain,
    updateRequired: () =>
      renderToString(createElement(QueryClientProvider, { client }, createElement(RootArea))) === 'update-required',
  };
}

beforeEach(() => {
  served.config = {};
});

describe('appConfigQuery (the start-up check)', () => {
  const startWith = async (minSupported: { ios: string; android: string }) => {
    serve(minSupported);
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
    serve({ ios: '1.0.0', android: '1.5.0' });
    const app = await start();
    expect(app.updateRequired()).toBe(true);

    serve({ ios: '1.0.0', android: '0.0.0' });
    await app.checkAgain();
    expect(app.updateRequired()).toBe(false);
  });

  it('keeps the update screen after a 426, whatever the minimum says, until a restart', async () => {
    serve({ ios: '1.0.0', android: '0.0.0' });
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
