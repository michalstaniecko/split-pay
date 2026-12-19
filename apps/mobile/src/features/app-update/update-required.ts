import { useSyncExternalStore } from 'react';

/**
 * Whether this build is too old to use the API (ADR-0033), the one source the
 * root layout routes on. Set by the start-up `minSupported` check and by any
 * 426 answer. It only ever turns on, and lasts until the app restarts.
 */
function createUpdateRequired() {
  let required = false;
  const listeners = new Set<() => void>();
  return {
    isRequired: (): boolean => required,
    require(): void {
      if (required) return;
      required = true;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const updateRequired = createUpdateRequired();

export function useUpdateRequired(): boolean {
  return useSyncExternalStore(updateRequired.subscribe, updateRequired.isRequired, updateRequired.isRequired);
}

/** `fetch` for the API client: any `426 APP_UPDATE_REQUIRED` answer sets `updateRequired`. */
export async function fetchWatchingForUpdateRequired(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, init);
  if (response.status === 426) updateRequired.require();
  return response;
}
