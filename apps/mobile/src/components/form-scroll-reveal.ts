import { type ComponentRef, createContext, use } from 'react';
import type { View } from 'react-native';

/** Scrolls the enclosing form so `target` is fully visible; a no-op outside a form that supports it. */
export type RevealInForm = (target: ComponentRef<typeof View>) => void;

export const FormScrollRevealContext = createContext<RevealInForm | null>(null);

const revealNothing: RevealInForm = () => undefined;

export function useRevealInForm(): RevealInForm {
  return use(FormScrollRevealContext) ?? revealNothing;
}

export interface WindowSpan {
  top: number;
  height: number;
}

/** How far the form must scroll down so `target` ends `margin` above the viewport's bottom; 0 if it already does. */
export function scrollNeededToReveal(viewport: WindowSpan, target: WindowSpan, margin: number): number {
  return Math.max(0, target.top + target.height + margin - (viewport.top + viewport.height));
}
