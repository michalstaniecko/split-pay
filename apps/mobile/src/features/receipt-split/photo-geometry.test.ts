import { describe, expect, it } from 'vitest';
import { pointAt, stripOf } from './photo-geometry';

const photo = { width: 1200, height: 1600 };

describe('photo geometry', () => {
  it('turns a press into a fraction of the photo', () => {
    expect(pointAt({ x: 150, y: 900 }, { width: 300, height: 800 })).toEqual({ x: 0.5, y: 1, width: 0, height: 0 });
  });

  it('crops the photo to a line', () => {
    const strip = stripOf({ x: 0.25, y: 0.5, width: 0.5, height: 0.05 }, photo, 300);
    expect(strip.photo).toEqual({ width: 600, height: 800 });
    expect(strip).toMatchObject({ height: 60, x: -150, y: -390 });
  });
});
