import type { ComponentRef, Ref } from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';

export type FormScrollViewProps = ScrollViewProps & { ref?: Ref<ComponentRef<typeof ScrollView>> };

/**
 * The scroll view for a screen or form sheet with text inputs: keeps the
 * focused input above the keyboard and the whole form scrollable while the
 * keyboard is open. Use it instead of a `KeyboardAvoidingView` around a
 * `ScrollView`.
 *
 * iOS (and web, where the prop does nothing): the native
 * `automaticallyAdjustKeyboardInsets`. A `KeyboardAvoidingView` in an iOS form
 * sheet left the sheet blank whenever the form rendered on the first frame.
 * Android: `form-scroll-view.android.tsx` (#205).
 */
export function FormScrollView(props: FormScrollViewProps) {
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets {...props} />;
}
