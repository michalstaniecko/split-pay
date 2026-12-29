import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({}));

const { scrollLeavingVisible, scrollNeededToReveal } = await import('./form-scroll-reveal');

describe('scrollNeededToReveal', () => {
  const viewport = { top: 100, height: 600 };

  it('scrolls a calendar that opens below the viewport up to the margin above its bottom', () => {
    expect(scrollNeededToReveal(viewport, { top: 600, height: 350 }, 16)).toBe(266);
  });

  it('leaves the form where it is when the target already fits', () => {
    expect(scrollNeededToReveal(viewport, { top: 200, height: 300 }, 16)).toBe(0);
    expect(scrollNeededToReveal(viewport, { top: 384, height: 300 }, 16)).toBe(0);
  });
});

describe('scrollLeavingVisible', () => {
  const viewport = { top: 100, height: 600 };

  it('lets the form scroll until the focused input reaches the margin below the top', () => {
    expect(scrollLeavingVisible(viewport, { top: 400, height: 50 }, 16)).toBe(284);
  });

  it('allows no scroll when the focused input is already at the top', () => {
    expect(scrollLeavingVisible(viewport, { top: 110, height: 50 }, 16)).toBe(0);
  });
});
