import { type ComponentRef, type Ref, useImperativeHandle, useRef } from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import { FormScrollRevealContext, type RevealInForm, scrollNeededToReveal } from './form-scroll-reveal';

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
 *
 * It also lets content that grows in place, like the iOS date field's inline
 * calendar, scroll itself into view (`useRevealInForm`).
 */
export function FormScrollView({ ref, onScroll, ...props }: FormScrollViewProps) {
  const { theme } = useUnistyles();
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  useImperativeHandle(ref, () => scrollView.current!, []);

  const reveal: RevealInForm = (target) => {
    const scroll = scrollView.current;
    if (!scroll) return;
    scroll.measureInWindow((_x, top, _width, height) => {
      target.measureInWindow((_targetX, targetTop, _targetWidth, targetHeight) => {
        const needed = scrollNeededToReveal({ top, height }, { top: targetTop, height: targetHeight }, theme.space(4));
        if (needed > 0) scroll.scrollTo({ y: offset.current + needed, animated: true });
      });
    });
  };

  return (
    <FormScrollRevealContext value={reveal}>
      <ScrollView
        ref={scrollView}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={16}
        onScroll={(event) => {
          offset.current = event.nativeEvent.contentOffset.y;
          onScroll?.(event);
        }}
        {...props}
      />
    </FormScrollRevealContext>
  );
}
