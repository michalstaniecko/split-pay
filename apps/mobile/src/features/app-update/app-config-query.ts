import { AppConfig } from '@split-pay/shared';
import { queryOptions } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { Platform } from 'react-native';
import { api } from '@/lib/api';

/**
 * `GET /app-config`, read on start and hourly after (ADR-0033). Native only:
 * the web export ships with the API.
 */
export const appConfigQuery = () =>
  queryOptions({
    queryKey: ['app-config'],
    queryFn: async () => AppConfig.parse(await parseResponse(api['app-config'].$get())),
    staleTime: 60 * 60 * 1000,
    enabled: Platform.OS !== 'web',
  });
