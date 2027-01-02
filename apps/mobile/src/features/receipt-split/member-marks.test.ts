import { describe, expect, it } from 'vitest';
import { memberMarks } from './member-marks';

const marksOf = (...names: string[]) => [...memberMarks(names.map((displayName) => ({ id: displayName, displayName }))).values()];

describe('memberMarks', () => {
  it('uses one letter, two when members share it', () => {
    expect(marksOf('Ola', 'Tomek', 'tadek').map((mark) => mark.initials)).toEqual(['O', 'To', 'Ta']);
    expect(marksOf('', 'Żaneta').map((mark) => mark.initials)).toEqual(['?', 'Ż']);
  });

  it('gives the first members different colours', () => {
    expect(new Set(marksOf('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h').map((mark) => mark.color)).size).toBe(8);
  });
});
