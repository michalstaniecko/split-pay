import { type ComponentRef, type ReactNode, useEffect, useEffectEvent, useRef } from 'react';
import { Keyboard, View } from 'react-native';
import { useRevealAboveKeyboard } from './form-scroll-reveal';

/**
 * Wraps a form's save button, or a panel's fields: when the keyboard opens over it, the enclosing
 * `FormScrollView` scrolls it into view. A decimal pad has no return key, so a
 * covered button would leave no visible way to finish. No-op on Android.
 */
export function RevealedAboveKeyboard({ children }: { children: ReactNode }) {
  const content = useRef<ComponentRef<typeof View>>(null);
  const revealAboveKeyboard = useRevealAboveKeyboard();
  const revealContent = useEffectEvent((keyboardHeight: number) => {
    if (content.current) revealAboveKeyboard(content.current, keyboardHeight);
  });

  useEffect(() => {
    // Not "will show": a sheet may still be growing to its large detent then, so positions would be stale.
    const subscription = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => revealContent(endCoordinates.height));
    return () => subscription.remove();
  }, []);

  return (
    <View ref={content} collapsable={false}>
      {children}
    </View>
  );
}
