import { createApiClient } from '@split-pay/api/client';
import { apiUrl } from './api-url';

/**
 * Typed API client on the web (admin panel, ADR-0028): the browser sends the
 * session cookie it holds for the API host; no manual cookie header.
 */
export const api = createApiClient(apiUrl, { init: { credentials: 'include' } });
