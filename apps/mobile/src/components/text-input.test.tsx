import { describe, expect, it, vi } from 'vitest';
import { render } from '../test/native-stub';

vi.mock('react-native', async () => {
  const { reactNative } = await import('../test/native-stub');
  type Style = Record<string, unknown> | Style[] | undefined;
  const flatten = (style: Style): Record<string, unknown> =>
    Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : (style ?? {});
  return {
    ...reactNative,
    TextInput: ({ style }: { style?: Style }) => <input style={flatten(style)} />,
  };
});
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);

const { TextInput } = await import('./text-input');

describe('TextInput', () => {
  it('sets letter spacing and alignment explicitly, so a recycled iOS view cannot leak its own', () => {
    expect(render(<TextInput />)).toBe('<input style="letter-spacing:0;text-align:auto"/>');
  });

  it("lets the caller's style override them", () => {
    expect(render(<TextInput style={{ letterSpacing: 8, textAlign: 'center' }} />)).toBe(
      '<input style="letter-spacing:8px;text-align:center"/>',
    );
  });
});
