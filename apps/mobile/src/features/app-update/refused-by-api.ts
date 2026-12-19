/**
 * Whether the API has refused this build with `426 APP_UPDATE_REQUIRED`
 * (ADR-0033). The refusal is authoritative, so it only ever turns on, and
 * lasts until the app restarts.
 */
function createRefusedByApi() {
  let refused = false;
  const listeners = new Set<() => void>();
  return {
    isRefused: (): boolean => refused,
    refuse(): void {
      if (refused) return;
      refused = true;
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

export const refusedByApi = createRefusedByApi();

/** `fetch` for the API client: any `426 APP_UPDATE_REQUIRED` answer sets `refusedByApi`. */
export async function fetchWatchingForUpdateRequired(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, init);
  if (response.status === 426) refusedByApi.refuse();
  return response;
}
