import { AppConfig } from '@split-pay/shared';
import { queryOptions } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { Platform } from 'react-native';
import { z } from 'zod';
import { api } from '@/lib/api';
import { deviceStorage } from '@/lib/device-storage';
import { thisBuild } from './this-build';

const KEY = 'app-config';

/**
 * The API answers for the build that asked, so the copy on the device is
 * stamped with that build's version. After an update the old copy is ignored:
 * an "update available" notice must not outlive the update (ADR-0033).
 */
const CachedAppConfig = z.object({ appVersion: z.string(), config: z.unknown() });
const thisVersion = thisBuild.kind === 'app' ? thisBuild.version : null;

function loadCachedConfig(): AppConfig | undefined {
  const stored = deviceStorage.getItem(KEY);
  if (!stored || !thisVersion) return undefined;
  try {
    const cached = CachedAppConfig.parse(JSON.parse(stored));
    return cached.appVersion === thisVersion ? AppConfig.parse(cached.config) : undefined;
  } catch {
    return undefined;
  }
}

function storeConfig(config: AppConfig): void {
  if (thisVersion) deviceStorage.setItem(KEY, JSON.stringify({ appVersion: thisVersion, config }));
}

/**
 * `GET /app-config`, read on start and hourly after (ADR-0033). The last answer
 * is kept on the device for this app version, so a restart without network
 * still shows its notices and, below the minimum, the update screen at once.
 * Native only: the web export ships with the API.
 */
export const appConfigQuery = () =>
  queryOptions({
    queryKey: ['app-config'],
    queryFn: async () => {
      const config = AppConfig.parse(await parseResponse(api['app-config'].$get()));
      storeConfig(config);
      return config;
    },
    initialData: loadCachedConfig,
    // The cached copy counts as stale, so it is refreshed on first use.
    initialDataUpdatedAt: 0,
    staleTime: 60 * 60 * 1000,
    enabled: Platform.OS !== 'web',
  });
