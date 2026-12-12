import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import { apiUrl } from './api-url';

/**
 * Better Auth client on the web (admin panel, ADR-0028). The session is
 * Better Auth's own HttpOnly cookie on the API host, which the browser keeps
 * and sends (web and API are same-site). No SecureStore, no `expoClient`, no
 * token in `localStorage`.
 */
export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [emailOTPClient()],
  fetchOptions: { credentials: 'include' },
});
