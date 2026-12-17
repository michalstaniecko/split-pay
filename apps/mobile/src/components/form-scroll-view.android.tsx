import type { Ref } from 'react';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useUnistyles } from 'react-native-unistyles';
import type { FormScrollViewProps } from './form-scroll-view';

/**
 * Android: the app is edge-to-edge, so `windowSoftInputMode="adjustResize"`
 * no longer shrinks the window and `automaticallyAdjustKeyboardInsets` is
 * iOS-only; nothing kept inputs above the keyboard (#205).
 * `KeyboardAwareScrollView` (needs the root `KeyboardProvider`) scrolls the
 * focused input into view and adds the keyboard's height to the scrollable
 * area. `nestedScrollEnabled` lets a form sheet's content scroll back up
 * instead of the sheet collapsing (see `apps/mobile/AGENTS.md`).
 */
export function FormScrollView({ ref, ...props }: FormScrollViewProps) {
  const { theme } = useUnistyles();
  return (
    <KeyboardAwareScrollView
      // Its ref is a ScrollView with one extra method, so a ScrollView ref gets everything it expects.
      ref={ref as Ref<KeyboardAwareScrollViewRef>}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      // Space kept between the focused input and the keyboard.
      bottomOffset={theme.space(6)}
      {...props}
    />
  );
}
