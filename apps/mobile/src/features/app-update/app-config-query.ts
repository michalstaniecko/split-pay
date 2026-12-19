import { AppConfig, requiresUpdate } from '@split-pay/shared';
import { queryOptions } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { api } from '@/lib/api';
import { thisBuild } from './this-build';
import { updateRequired } from './update-required';

/**
 * `GET /app-config`, read on start and hourly after (ADR-0033). A
 * `minSupported` above this build sets `updateRequired`.
 */
export const appConfigQuery = () =>
  queryOptions({
    queryKey: ['app-config'],
    queryFn: async () => {
      const config = AppConfig.parse(await parseResponse(api['app-config'].$get()));
      if (requiresUpdate(thisBuild, config.minSupported)) updateRequired.require();
      return config;
    },
    staleTime: 60 * 60 * 1000,
  });
