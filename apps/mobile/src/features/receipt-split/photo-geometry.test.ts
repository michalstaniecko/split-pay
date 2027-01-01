import { describe, expect, it } from 'vitest';
import { centredFraction, offsetCentring, photoSizeIn, pointAt, stripOf } from './photo-geometry';

const photo = { width: 1200, height: 1600 };

describe('photo geometry', () => {
  it('fits the photo to the width and zooms it', () => {
    expect(photoSizeIn(300, photo, 2)).toEqual({ width: 600, height: 800 });
  });

  it('keeps the same spot in the middle across zooms', () => {
    const fraction = centredFraction(100, 800, 400);
    expect(centredFraction(offsetCentring(fraction, 1600, 400), 1600, 400)).toBeCloseTo(fraction);
  });

  it('never scrolls past the edges', () => {
    expect(offsetCentring(0, 800, 400)).toBe(0);
    expect(offsetCentring(1, 800, 400)).toBe(400);
    expect(offsetCentring(1, 300, 400)).toBe(0);
  });

  it('turns a press into a fraction of the photo', () => {
    expect(pointAt({ x: 150, y: 900 }, { width: 300, height: 800 })).toEqual({ x: 0.5, y: 1, width: 0, height: 0 });
  });

  it('crops the photo to a line', () => {
    const strip = stripOf({ x: 0.25, y: 0.5, width: 0.5, height: 0.05 }, photo, 300);
    expect(strip.photo).toEqual({ width: 600, height: 800 });
    expect(strip).toMatchObject({ height: 60, x: -150, y: -390 });
  });
});
