import type { Ref } from 'react';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import type { FormScrollViewProps } from './form-scroll-view';

/**
 * Android: the app is edge-to-edge, so `windowSoftInputMode="adjustResize"`
 * no longer shrinks the window and `automaticallyAdjustKeyboardInsets` is
 * iOS-only; nothing kept inputs above the keyboard (#205).
 * `KeyboardAwareScrollView` (needs the root `KeyboardProvider`) scrolls the
 * focused input into view and adds the keyboard's height to the scrollable
 * area.
 */
export function FormScrollView({ ref, ...props }: FormScrollViewProps) {
  return (
    <KeyboardAwareScrollView
      // Its ref is a ScrollView with one extra method, so a ScrollView ref gets everything it expects.
      ref={ref as Ref<KeyboardAwareScrollViewRef>}
      keyboardShouldPersistTaps="handled"
      bottomOffset={BOTTOM_OFFSET}
      {...props}
    />
  );
}

/** Space kept between the focused input and the keyboard. */
const BOTTOM_OFFSET = 24;
