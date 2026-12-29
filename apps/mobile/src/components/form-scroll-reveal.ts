import { type ComponentRef, createContext, use } from 'react';
import type { View } from 'react-native';

/** Scrolls the enclosing form so `target` is fully visible; a no-op outside a form that supports it. */
export type RevealInForm = (target: ComponentRef<typeof View>) => void;

/** Like `RevealInForm`, but above an open keyboard and never scrolling the focused input out of view. */
export type RevealAboveKeyboard = (target: ComponentRef<typeof View>, keyboardHeight: number) => void;

export interface FormScrollReveal {
  reveal: RevealInForm;
  revealAboveKeyboard: RevealAboveKeyboard;
}

export const FormScrollRevealContext = createContext<FormScrollReveal | null>(null);

const revealNothing = () => undefined;

export function useRevealInForm(): RevealInForm {
  return use(FormScrollRevealContext)?.reveal ?? revealNothing;
}

export function useRevealAboveKeyboard(): RevealAboveKeyboard {
  return use(FormScrollRevealContext)?.revealAboveKeyboard ?? revealNothing;
}

export interface WindowSpan {
  top: number;
  height: number;
}

/** How far the form must scroll down so `target` ends `margin` above the viewport's bottom; 0 if it already does. */
export function scrollNeededToReveal(viewport: WindowSpan, target: WindowSpan, margin: number): number {
  return Math.max(0, target.top + target.height + margin - (viewport.top + viewport.height));
}

/** How far the form can scroll down before `focused` gets closer than `margin` to the viewport's top. */
export function scrollLeavingVisible(viewport: WindowSpan, focused: WindowSpan, margin: number): number {
  return Math.max(0, focused.top - margin - viewport.top);
}
