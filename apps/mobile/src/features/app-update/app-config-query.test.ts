import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// An Android build 1.4.0 reading /app-config from a fake API.
const served = vi.hoisted(() => ({ config: {} as unknown }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.4.0' } } }));
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@split-pay/api/client');
  return { api: createApiClient('http://api.test', { fetch: async () => Response.json(served.config) }) };
});

async function startWith(minSupported: { ios: string; android: string }) {
  vi.resetModules();
  served.config = { minSupported, notices: [] };
  const { appConfigQuery } = await import('./app-config-query');
  const { updateRequired } = await import('./update-required');
  await new QueryClient().fetchQuery(appConfigQuery());
  return updateRequired.isRequired();
}

describe('appConfigQuery (the start-up check)', () => {
  beforeEach(() => {
    served.config = {};
  });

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
});
