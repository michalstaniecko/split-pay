import { describe, expect, it } from 'vitest';
import {
  layoutOf,
  MAX_ZOOM,
  minZoom,
  type PhotoView,
  type Point,
  sizeAt,
  viewCentredOn,
  viewMovedBy,
  viewWithin,
  viewZoomedAt,
} from './photo-view';

const photo = { width: 1200, height: 1600 };
const frame = { width: 300, height: 300 };
const layout = layoutOf(photo, frame, 'width');

const spotUnder = (point: Point, view: PhotoView): Point => {
  const size = sizeAt(layout, view.zoom);
  return { x: (point.x - view.x) / size.width, y: (point.y - view.y) / size.height };
};

describe('photo view', () => {
  it('fits the photo to the width of the frame or whole into it', () => {
    expect(layout.fitted).toEqual({ width: 300, height: 400 });
    expect(layoutOf(photo, frame, 'whole').fitted).toEqual({ width: 225, height: 300 });
  });

  it('zooms out until the whole photo is visible, and no further', () => {
    expect(minZoom(layout)).toBe(0.75);
    expect(minZoom(layoutOf(photo, frame, 'whole'))).toBe(1);
    expect(viewWithin(layout, { zoom: 0.1, x: 0, y: 0 })).toEqual({ zoom: 0.75, x: 37.5, y: 0 });
  });

  it('moves in both directions at once', () => {
    expect(viewMovedBy(layout, { zoom: 2, x: -100, y: -100 }, { x: 30, y: -40 })).toEqual({ zoom: 2, x: -70, y: -140 });
  });

  it('never moves past the edges of the photo', () => {
    expect(viewMovedBy(layout, { zoom: 2, x: -100, y: -100 }, { x: 500, y: 500 })).toEqual({ zoom: 2, x: 0, y: 0 });
    expect(viewMovedBy(layout, { zoom: 2, x: -100, y: -100 }, { x: -500, y: -900 })).toEqual({ zoom: 2, x: -300, y: -500 });
  });

  it('keeps the spot between the fingers in place while zooming', () => {
    const fingers = { x: 120, y: 200 };
    const before = { zoom: 2, x: -100, y: -150 };
    const after = viewZoomedAt(layout, before, 3, fingers);
    expect(after.zoom).toBe(3);
    expect(spotUnder(fingers, after).x).toBeCloseTo(spotUnder(fingers, before).x);
    expect(spotUnder(fingers, after).y).toBeCloseTo(spotUnder(fingers, before).y);
  });

  it('does not drift when pinched past the largest zoom', () => {
    const atMax = { zoom: MAX_ZOOM, x: -400, y: -500 };
    expect(viewZoomedAt(layout, atMax, MAX_ZOOM * 2, { x: 50, y: 250 })).toEqual(atMax);
  });

  it('puts a spot in the middle of the frame, as far as the edges allow', () => {
    const middle = { x: 150, y: 150 };
    expect(spotUnder(middle, viewCentredOn(layout, 2, { x: 0.5, y: 0.6 })).y).toBeCloseTo(0.6);
    expect(viewCentredOn(layout, 2, { x: 0, y: 0 })).toEqual({ zoom: 2, x: 0, y: 0 });
  });
});
