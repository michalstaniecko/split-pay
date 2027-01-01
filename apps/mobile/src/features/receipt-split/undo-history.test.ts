import { describe, expect, it } from 'vitest';
import { historyOf, undone, withChange } from './undo-history';

describe('undo history', () => {
  it('goes back one change at a time and stops at the start', () => {
    const changed = withChange(withChange(historyOf(1), 2), 3);
    expect(undone(changed).current).toBe(2);
    expect(undone(undone(undone(changed)))).toEqual(historyOf(1));
  });
});
