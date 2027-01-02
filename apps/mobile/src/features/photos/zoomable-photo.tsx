import { Image } from 'expo-image';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';
import { photoCacheKey } from './member-avatar';
import {
  layoutOf,
  MAX_ZOOM,
  minZoom,
  offsetRange,
  type PhotoFit,
  type PhotoLayout,
  type PhotoView,
  type Point,
  type Size,
  sizeAt,
  viewCentredOn,
  viewMovedBy,
  viewWithin,
  viewZoomedAt,
  zoomedIn,
  zoomedOut,
} from './photo-view';

const DOUBLE_TAP_ZOOM = 2.5;
const NOT_MEASURED: Size = { width: 0, height: 0 };

export interface ZoomControls {
  /** Null when the photo cannot be zoomed any further that way. */
  zoomIn: (() => void) | null;
  zoomOut: (() => void) | null;
}

/**
 * A photo handled like in the system gallery: one finger moves it in any
 * direction, two fingers zoom it around the spot between them and move it at
 * the same time. What lies on the photo moves with it and keeps its own size.
 */
export function ZoomablePhoto({
  uri,
  photoSize,
  onPhotoSize,
  fit,
  accessibilityLabel,
  focus = null,
  doubleTapZooms = false,
  press,
  overlay,
  controls,
}: {
  uri: string;
  /** Only its proportions matter. */
  photoSize: Size;
  onPhotoSize: (size: Size) => void;
  fit: PhotoFit;
  accessibilityLabel: string;
  /** A spot to bring to the middle, in fractions of the photo. */
  focus?: Point | null;
  doubleTapZooms?: boolean;
  /** `at` is a point on the photo drawn in the size `shown`. */
  press?: { accessibilityLabel: string; onPress: (at: Point, shown: Size) => void };
  /** Drawn over the photo; place it in percentages, so that it follows the photo while it is zoomed. */
  overlay?: (shown: Size) => ReactNode;
  controls?: (zoom: ZoomControls) => ReactNode;
}) {
  const [frame, setFrame] = useState(NOT_MEASURED);
  const layout = useMemo(() => layoutOf(photoSize, frame, fit), [photoSize, frame, fit]);
  const measured = frame.width > 0 && frame.height > 0;
  const { gesture, canvasStyle, photoStyle, settledZoom, currentZoom, zoomTo } = usePhotoGestures(layout, {
    focus: measured ? focus : null,
    doubleTapZooms,
  });

  return (
    <GestureHandlerRootView style={FILL}>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.frame}
          onLayout={({ nativeEvent }) =>
            setFrame({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
          }>
          {measured ? (
            <Animated.View style={[CANVAS, canvasStyle]}>
              <Animated.View style={[PHOTO, layout.fitted, photoStyle]}>
                <Image
                  source={{ uri, cacheKey: photoCacheKey(uri) }}
                  style={layout.fitted}
                  contentFit="contain"
                  // Zooming scales this view, so the image needs all its pixels, not only those visible at zoom 1.
                  allowDownscaling={false}
                  onLoad={({ source }) => onPhotoSize({ width: source.width, height: source.height })}
                  accessibilityLabel={accessibilityLabel}
                />
              </Animated.View>
              {press ? (
                <Pressable
                  style={styles.cover}
                  accessibilityRole="button"
                  accessibilityLabel={press.accessibilityLabel}
                  onPress={({ nativeEvent }) =>
                    press.onPress({ x: nativeEvent.locationX, y: nativeEvent.locationY }, sizeAt(layout, currentZoom()))
                  }
                />
              ) : null}
              {overlay?.(sizeAt(layout, settledZoom))}
            </Animated.View>
          ) : null}
        </View>
      </GestureDetector>
      {controls?.({
        zoomIn: settledZoom < MAX_ZOOM ? () => zoomTo(zoomedIn(layout, currentZoom())) : null,
        zoomOut: settledZoom > minZoom(layout) ? () => zoomTo(zoomedOut(layout, currentZoom())) : null,
      })}
    </GestureHandlerRootView>
  );
}

function usePhotoGestures(
  layout: PhotoLayout,
  { focus, doubleTapZooms }: { focus: Point | null; doubleTapZooms: boolean },
) {
  const zoom = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  /** The zoom after the last gesture: what React renders, while the shared values change on every frame. */
  const [settledZoom, setSettledZoom] = useState(1);

  // The stored offsets can be outside a layout that has just changed, e.g. when the panel below opened.
  const current = (): PhotoView => {
    'worklet';
    return viewWithin(layout, { zoom: zoom.get(), x: x.get(), y: y.get() });
  };
  const show = (view: PhotoView) => {
    'worklet';
    zoom.set(view.zoom);
    x.set(view.x);
    y.set(view.y);
  };
  const glideTo = (view: PhotoView) => {
    'worklet';
    const from = current();
    show(from);
    zoom.set(withTiming(view.zoom));
    x.set(withTiming(view.x));
    y.set(withTiming(view.y));
    scheduleOnRN(setSettledZoom, view.zoom);
  };
  const stop = () => {
    'worklet';
    cancelAnimation(zoom);
    cancelAnimation(x);
    cancelAnimation(y);
  };

  const pan = usePanGesture({
    averageTouches: true,
    onBegin: () => {
      'worklet';
      stop();
    },
    onUpdate: ({ changeX, changeY }) => {
      'worklet';
      show(viewMovedBy(layout, current(), { x: changeX, y: changeY }));
    },
    onDeactivate: ({ velocityX, velocityY, canceled }) => {
      'worklet';
      if (canceled) return;
      const size = sizeAt(layout, current().zoom);
      x.set(withDecay({ velocity: velocityX, clamp: offsetRange(size.width, layout.frame.width) }));
      y.set(withDecay({ velocity: velocityY, clamp: offsetRange(size.height, layout.frame.height) }));
    },
  });
  const pinch = usePinchGesture({
    onUpdate: ({ scaleChange, focalX, focalY }) => {
      'worklet';
      const view = current();
      show(viewZoomedAt(layout, view, view.zoom * scaleChange, { x: focalX, y: focalY }));
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setSettledZoom, zoom.get());
    },
  });
  const doubleTap = useTapGesture({
    enabled: doubleTapZooms,
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet';
      const view = current();
      glideTo(viewZoomedAt(layout, view, view.zoom > 1 ? 1 : DOUBLE_TAP_ZOOM, { x: event.x, y: event.y }));
    },
  });
  const gesture = useSimultaneousGestures(doubleTap, pan, pinch);

  const focusX = focus?.x ?? null;
  const focusY = focus?.y ?? null;
  useEffect(() => {
    if (focusX === null || focusY === null) return;
    const view = viewCentredOn(layout, zoom.get(), { x: focusX, y: focusY });
    x.set(withTiming(view.x));
    y.set(withTiming(view.y));
  }, [focusX, focusY, layout, zoom, x, y]);

  // Reanimated follows only the shared values named in the worklet itself, so `current()` would never update this.
  const shownView = useDerivedValue(() => viewWithin(layout, { zoom: zoom.get(), x: x.get(), y: y.get() }));
  const canvasStyle = useAnimatedStyle(() => {
    const view = shownView.get();
    return { ...sizeAt(layout, view.zoom), transform: [{ translateX: view.x }, { translateY: view.y }] };
  });
  const photoStyle = useAnimatedStyle(() => ({ transform: [{ scale: shownView.get().zoom }] }));

  return {
    gesture,
    canvasStyle,
    photoStyle,
    settledZoom,
    currentZoom: () => current().zoom,
    zoomTo: (next: number) =>
      glideTo(viewZoomedAt(layout, current(), next, { x: layout.frame.width / 2, y: layout.frame.height / 2 })),
  };
}

// Plain objects: Unistyles styles reach only React Native's own components on the web.
const FILL = { flex: 1 } as const;
// Places on a photo are physical: in a right-to-left layout `start` must stay the photo's left edge.
const CANVAS = { position: 'absolute', top: 0, start: 0, direction: 'ltr' } as const;
const PHOTO = { position: 'absolute', top: 0, start: 0, transformOrigin: 'top left' } as const;

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: 'hidden',
    direction: 'ltr',
  },
  cover: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
  },
});
