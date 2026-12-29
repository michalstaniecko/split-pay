/** Who sends a request of the scenario; `null` = signed out. */
export type Person = 'ania' | 'bartek' | 'kasia';

/** How a release's app reads a response with a schema, beyond taking its fields as typed. */
export type ReadAs = 'entry' | 'entryConflict' | 'groupDelta' | 'changes' | 'appConfig' | 'rateTable';

export interface ContractRequest {
  as: Person | null;
  method: string;
  path: string;
  body?: unknown;
  readAs?: ReadAs;
}

/** One request a released app sends and the answer the API gave it then. */
export interface Exchange {
  request: ContractRequest;
  response: { status: number; body: unknown };
}

/** Everything recorded for one released app version, in the order it was sent. */
export interface ReleaseRecording {
  version: string;
  commit: string;
  exchanges: Exchange[];
}
