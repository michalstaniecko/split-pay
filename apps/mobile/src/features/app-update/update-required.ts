import { requiresUpdate } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { appConfigQuery } from './app-config-query';
import { refusedByApi } from './refused-by-api';
import { thisBuild } from './this-build';

/**
 * Whether this build is too old to use the API (ADR-0033), the one source the
 * root layout routes on: the API refused it with a 426, or the latest
 * `/app-config` puts this platform's minimum above it. The minimum is read
 * from each answer, so lowering it lets the app back in on the next one.
 */
export function useUpdateRequired(): boolean {
  const refused = useSyncExternalStore(refusedByApi.subscribe, refusedByApi.isRefused, refusedByApi.isRefused);
  const belowMinimum = useQuery({
    ...appConfigQuery(),
    select: (config) => requiresUpdate(thisBuild, config.minSupported),
  }).data;
  return refused || belowMinimum === true;
}
