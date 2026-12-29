import { type ComponentRef, type Ref, useImperativeHandle, useRef } from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import {
  FormScrollRevealContext,
  type RevealAboveKeyboard,
  type RevealInForm,
  scrollLeavingVisible,
  scrollNeededToReveal,
  type WindowSpan,
} from './form-scroll-reveal';
import { focusedTextInput } from './text-input';

export type FormScrollViewProps = ScrollViewProps & { ref?: Ref<ComponentRef<typeof ScrollView>> };

interface MeasurableInWindow {
  measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
}

function spanInWindow(view: MeasurableInWindow): Promise<WindowSpan> {
  return new Promise((resolve) => view.measureInWindow((_x, top, _width, height) => resolve({ top, height })));
}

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
 * calendar, scroll itself into view (`useRevealInForm`), and a save button come
 * up above the keyboard (`RevealedAboveKeyboard`): the native inset only makes
 * room to scroll and brings up the focused input alone.
 */
export function FormScrollView({ ref, onScroll, ...props }: FormScrollViewProps) {
  const { theme } = useUnistyles();
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  useImperativeHandle(ref, () => scrollView.current!, []);

  const margin = theme.space(4);
  const scrollDownBy = (distance: number) => {
    if (distance > 0) scrollView.current?.scrollTo({ y: offset.current + distance, animated: true });
  };

  const reveal: RevealInForm = async (target) => {
    if (!scrollView.current) return;
    const [viewport, span] = await Promise.all([spanInWindow(scrollView.current), spanInWindow(target)]);
    scrollDownBy(scrollNeededToReveal(viewport, span, margin));
  };

  const revealAboveKeyboard: RevealAboveKeyboard = async (target, keyboardHeight) => {
    const focusedInput = focusedTextInput();
    if (!scrollView.current || !focusedInput) return;
    const [viewport, span, focused] = await Promise.all([
      spanInWindow(scrollView.current),
      spanInWindow(target),
      spanInWindow(focusedInput),
    ]);
    const uncovered = { top: viewport.top, height: viewport.height - keyboardHeight };
    scrollDownBy(Math.min(scrollNeededToReveal(uncovered, span, margin), scrollLeavingVisible(viewport, focused, margin)));
  };

  return (
    <FormScrollRevealContext value={{ reveal, revealAboveKeyboard }}>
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
