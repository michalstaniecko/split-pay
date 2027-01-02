import type { ReceiptBox } from '@split-pay/shared';
import type { Size } from '../photos/photo-view';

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
