export interface Size {
  width: number;
  height: number;
}

/** Until the photo has loaded: a phone photo in portrait. */
export const ASSUMED_PHOTO_SIZE: Size = { width: 3, height: 4 };

export interface Point {
  x: number;
  y: number;
}

/** Where the photo is in its frame: `x` and `y` are its top-left corner, `zoom` multiplies its fitted size. */
export interface PhotoView extends Point {
  zoom: number;
}

/** The frame on screen and the photo's size in it at zoom 1. */
export interface PhotoLayout {
  frame: Size;
  fitted: Size;
}

/** At zoom 1 the photo fills the frame's width, or is visible whole. */
export type PhotoFit = 'width' | 'whole';

export const MAX_ZOOM = 4;
const ZOOM_STEP = 1.5;

export function layoutOf(photo: Size, frame: Size, fit: PhotoFit): PhotoLayout {
  const byWidth = frame.width / photo.width;
  const scale = fit === 'width' ? byWidth : Math.min(byWidth, frame.height / photo.height);
  return { frame, fitted: { width: photo.width * scale, height: photo.height * scale } };
}

/** The whole photo can always be seen, also one taller than the frame. */
export function minZoom({ frame, fitted }: PhotoLayout): number {
  'worklet';
  return Math.min(1, frame.width / fitted.width, frame.height / fitted.height);
}

export function zoomWithin(layout: PhotoLayout, zoom: number): number {
  'worklet';
  return Math.min(Math.max(zoom, minZoom(layout)), MAX_ZOOM);
}

export const zoomedIn = (layout: PhotoLayout, zoom: number) => zoomWithin(layout, zoom * ZOOM_STEP);
export const zoomedOut = (layout: PhotoLayout, zoom: number) => zoomWithin(layout, zoom / ZOOM_STEP);

export function sizeAt({ fitted }: PhotoLayout, zoom: number): Size {
  'worklet';
  return { width: fitted.width * zoom, height: fitted.height * zoom };
}

/** Allowed offsets along one axis: a photo smaller than the frame stays in the middle, a bigger one covers it. */
export function offsetRange(photoLength: number, frameLength: number): [number, number] {
  'worklet';
  const slack = frameLength - photoLength;
  return slack >= 0 ? [slack / 2, slack / 2] : [slack, 0];
}

function clampedTo([min, max]: [number, number], offset: number): number {
  'worklet';
  return Math.min(Math.max(offset, min), max);
}

/** The nearest view that is allowed in this layout. */
export function viewWithin(layout: PhotoLayout, view: PhotoView): PhotoView {
  'worklet';
  const zoom = zoomWithin(layout, view.zoom);
  const size = sizeAt(layout, zoom);
  return {
    zoom,
    x: clampedTo(offsetRange(size.width, layout.frame.width), view.x),
    y: clampedTo(offsetRange(size.height, layout.frame.height), view.y),
  };
}

export function viewMovedBy(layout: PhotoLayout, view: PhotoView, by: Point): PhotoView {
  'worklet';
  return viewWithin(layout, { zoom: view.zoom, x: view.x + by.x, y: view.y + by.y });
}

/** Zooms so that the spot of the photo under `focal` (a point of the frame) stays under it. */
export function viewZoomedAt(layout: PhotoLayout, view: PhotoView, zoom: number, focal: Point): PhotoView {
  'worklet';
  const nextZoom = zoomWithin(layout, zoom);
  const ratio = nextZoom / view.zoom;
  return viewWithin(layout, {
    zoom: nextZoom,
    x: focal.x - (focal.x - view.x) * ratio,
    y: focal.y - (focal.y - view.y) * ratio,
  });
}

/** Moves the photo so that `spot`, given in fractions of the photo, is in the middle of the frame. */
export function viewCentredOn(layout: PhotoLayout, zoom: number, spot: Point): PhotoView {
  'worklet';
  const size = sizeAt(layout, zoom);
  return viewWithin(layout, {
    zoom,
    x: layout.frame.width / 2 - spot.x * size.width,
    y: layout.frame.height / 2 - spot.y * size.height,
  });
}
