/** A value with the states before it, for an "undo" button. */
export interface UndoHistory<T> {
  current: T;
  past: readonly T[];
}

const MAX_STEPS = 50;

export const historyOf = <T>(current: T): UndoHistory<T> => ({ current, past: [] });

export const withChange = <T>({ current, past }: UndoHistory<T>, next: T): UndoHistory<T> => ({
  current: next,
  past: [...past, current].slice(-MAX_STEPS),
});

export function undone<T>(history: UndoHistory<T>): UndoHistory<T> {
  const previous = history.past.at(-1);
  return previous === undefined ? history : { current: previous, past: history.past.slice(0, -1) };
}
