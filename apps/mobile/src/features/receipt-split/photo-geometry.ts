import type { ReceiptBox } from '@split-pay/shared';

export interface Size {
  width: number;
  height: number;
}

export const MAX_ZOOM = 4;
const ZOOM_STEP = 1.5;

export const zoomedIn = (zoom: number) => Math.min(zoom * ZOOM_STEP, MAX_ZOOM);
export const zoomedOut = (zoom: number) => Math.max(zoom / ZOOM_STEP, 1);

/** The photo's size on screen: as wide as the viewport, times the zoom. */
export function photoSizeIn(viewportWidth: number, photo: Size, zoom: number): Size {
  const width = viewportWidth * zoom;
  return { width, height: (width * photo.height) / photo.width };
}

/** The scroll offset that puts `fraction` of the content in the middle of the viewport. */
export function offsetCentring(fraction: number, contentLength: number, viewportLength: number): number {
  return Math.max(0, Math.min(fraction * contentLength - viewportLength / 2, contentLength - viewportLength));
}

/** Which fraction of the content is in the middle of the viewport. */
export function centredFraction(offset: number, contentLength: number, viewportLength: number): number {
  return contentLength <= 0 ? 0 : (offset + viewportLength / 2) / contentLength;
}

/** A spot pressed on the photo as a place without a size. */
export const pointAt = (press: { x: number; y: number }, photo: Size): ReceiptBox => ({
  x: clampFraction(press.x / photo.width),
  y: clampFraction(press.y / photo.height),
  width: 0,
  height: 0,
});

const clampFraction = (n: number) => Math.min(Math.max(n, 0), 1);

/** Extra photo shown above and below a line, as a fraction of the line's height. */
const STRIP_MARGIN = 0.25;

/** How to crop the photo to one line that fills `stripWidth`: the strip's height and the photo's size and offset in it. */
export function stripOf(box: ReceiptBox, photo: Size, stripWidth: number): { height: number; photo: Size; x: number; y: number } {
  const scale = stripWidth / (box.width * photo.width);
  const shown = { width: photo.width * scale, height: photo.height * scale };
  const margin = box.height * shown.height * STRIP_MARGIN;
  return {
    height: box.height * shown.height + 2 * margin,
    photo: shown,
    x: -box.x * shown.width,
    y: margin - box.y * shown.height,
  };
}
