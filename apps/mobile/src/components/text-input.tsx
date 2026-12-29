import type { ComponentRef, Ref } from 'react';
import { TextInput as NativeTextInput, type TextInputProps as NativeTextInputProps } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

export type TextInputProps = NativeTextInputProps & { ref?: Ref<ComponentRef<typeof NativeTextInput>> };

/**
 * The app's text input: React Native's `TextInput` with an explicit
 * `letterSpacing` and `textAlign` under the caller's style. Use it instead of
 * importing `TextInput` from `react-native`.
 */
export function TextInput({ style, ref, ...props }: TextInputProps) {
  return <NativeTextInput ref={ref} {...props} style={[styles.base, style]} />;
}

/** The text input that has the keyboard, for measuring; null when none does. */
export const focusedTextInput = () => NativeTextInput.State.currentlyFocusedInput();

const styles = StyleSheet.create(() => ({
  // iOS Fabric recycles native text input views without resetting their text
  // attributes, and an input that leaves letterSpacing/textAlign unset sends
  // no value for them, so it inherits whatever the previous input used (e.g.
  // the sign-in code field's spaced, centred digits). Setting both on every
  // input keeps its look independent of the view it gets.
  base: {
    letterSpacing: 0,
    textAlign: 'auto',
  },
}));
