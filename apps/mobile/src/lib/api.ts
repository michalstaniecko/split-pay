import { createApiClient } from '@split-pay/api/client';
import { thisBuild, versionHeaders } from '@/features/app-update/this-build';
import { fetchWatchingForUpdateRequired } from '@/features/app-update/update-required';
import { apiUrl } from './api-url';
import { authClient } from './auth-client';

/**
 * Typed API client. Every request carries the session cookie that
 * `expoClient` keeps in SecureStore; `credentials: 'omit'` stops fetch from
 * replacing that manual cookie header. It also names this build's version
 * (ADR-0033), and a 426 answer to any request shows the update screen.
 */
export const api = createApiClient(apiUrl, {
  headers: async (): Promise<Record<string, string>> => {
    const cookie = await authClient.getCookie();
    return { ...versionHeaders(thisBuild), ...(cookie ? { cookie } : {}) };
  },
  fetch: fetchWatchingForUpdateRequired,
  init: { credentials: 'omit' },
});
