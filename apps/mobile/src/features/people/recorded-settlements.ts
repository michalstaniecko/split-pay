import { useSyncExternalStore } from 'react';
import type { RecordedSettlement } from './people-query';

interface Recorded {
  userId: string;
  settlements: RecordedSettlement[];
}

let recorded: Recorded | null = null;
const listeners = new Set<() => void>();

/** Hands the settlements recorded in the settle sheet to the person's screen underneath, which offers "Cofnij". */
export const recordedSettlements = {
  set(next: Recorded | null) {
    recorded = next;
    for (const listener of listeners) listener();
  },
  get: () => recorded,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useRecordedSettlements(userId: string): RecordedSettlement[] | null {
  const current = useSyncExternalStore(recordedSettlements.subscribe, recordedSettlements.get);
  return current?.userId === userId ? current.settlements : null;
}
