import { describe, expect, it, vi } from 'vitest';
import { render } from '../test/native-stub';

const layout = vi.hoisted(() => ({ isRTL: false }));

vi.mock('react-native', async () => ({
  ...(await import('../test/native-stub')).reactNative,
  I18nManager: layout,
}));
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);
vi.mock('lucide-react-native', async () => {
  const { ICON_NAMES } = await import('./icon-name');
  const glyph = (name: string) =>
    function Glyph(props: { style?: { transform?: object[] } }) {
      return <svg data-icon={name} data-transform={JSON.stringify(props.style?.transform ?? null)} />;
    };
  return Object.fromEntries(ICON_NAMES.map((name) => [name, glyph(name)]));
});

const { Icon } = await import('./icon');

const transformOf = (html: string) => html.match(/data-transform="([^"]*)"/)?.[1]?.replaceAll('&quot;', '"');

describe('Icon', () => {
  it('mirrors a forward-pointing chevron in a right-to-left layout', () => {
    layout.isRTL = true;
    expect(transformOf(render(<Icon name="ChevronRight" />))).toBe('[{"scaleX":-1}]');
  });

  it('leaves the chevron as it is left to right, and symmetric icons in either direction', () => {
    layout.isRTL = false;
    expect(transformOf(render(<Icon name="ChevronRight" />))).toBe('null');
    layout.isRTL = true;
    expect(transformOf(render(<Icon name="Settings" />))).toBe('null');
  });
});
