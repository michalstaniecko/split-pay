import { describe, expect, it, vi } from 'vitest';
import { render } from '../test/native-stub';

vi.mock('react-native', async () => (await import('../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);

const { Button } = await import('./button');

const renderButton = (variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive') =>
  render(<Button variant={variant} label="Zapisz" onPress={() => {}} />);
const container = (html: string) => html.match(/^<div role="button" style="([^"]*)"/)?.[1] ?? '';
const labelColor = (html: string) => html.match(/<span style="[^"]*color:(#[0-9A-F]{6})">Zapisz<\/span>/)?.[1];

// Fresh light: primary #7C3AED, onPrimary #FFFFFF, surface #FFFFFF, border #E7E1F7, text #1A1033, negative #F04438.
describe('Button', () => {
  it('primary (the default) is filled with the primary colour', () => {
    const html = renderButton();
    expect(container(html)).toContain('background-color:#7C3AED');
    expect(labelColor(html)).toBe('#FFFFFF');
  });

  it('secondary is a neutral outline on the surface', () => {
    const html = renderButton('secondary');
    expect(container(html)).toContain('background-color:#FFFFFF');
    expect(container(html)).toContain('border-color:#E7E1F7');
    expect(labelColor(html)).toBe('#1A1033');
  });

  it('tertiary is text only, in the primary colour', () => {
    const html = renderButton('tertiary');
    expect(container(html)).toContain('background-color:transparent');
    expect(container(html)).not.toContain('border-width');
    expect(labelColor(html)).toBe('#7C3AED');
  });

  it('destructive is a red outline with a red label', () => {
    const html = renderButton('destructive');
    expect(container(html)).toContain('background-color:transparent');
    expect(container(html)).toContain('border-color:#F04438');
    expect(labelColor(html)).toBe('#F04438');
  });

  it('every role keeps a 48pt tall, full-width touch target', () => {
    for (const variant of ['primary', 'secondary', 'tertiary', 'destructive'] as const) {
      expect(container(renderButton(variant))).toContain('min-height:48px');
    }
  });

  it('loading swaps the label for a spinner and dims the button', () => {
    const html = render(<Button variant="destructive" label="Wyloguj się" loading onPress={() => {}} />);
    expect(html).toContain('<progress>');
    expect(html).not.toContain('Wyloguj się');
    expect(container(html)).toContain('opacity:0.6');
  });
});
