import { z } from 'zod';
import { AppNotices } from './app-notice';
import { MinSupported } from './app-version';

/**
 * `GET /app-config` (ADR-0033): what the app reads on start, before and
 * without signing in. `notices` are the ones that apply to the requesting
 * build; one that does not parse is skipped, the others are kept.
 */
export const AppConfig = z.object({
  minSupported: MinSupported,
  notices: AppNotices,
});
export type AppConfig = z.output<typeof AppConfig>;
