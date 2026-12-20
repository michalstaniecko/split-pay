import { describe, expect, it, vi } from 'vitest';
import { render } from '../test/native-stub';

vi.mock('react-native', async () => (await import('../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../test/native-stub')).icon);

const { ListRow } = await import('./list-row');
const { ListGroup } = await import('./list-group');

const rowStyle = (html: string) => html.match(/^<div role="button" style="([^"]*)"/)?.[1] ?? '';
const textOf = (html: string) => html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean);

// Fresh light: text #1A1033, textMuted #6B6385, primary #7C3AED, negative #F04438, border #E7E1F7.
describe('ListRow', () => {
  it('a link reads label, then its current value, then a muted chevron at the end', () => {
    const html = render(<ListRow kind="link" label="Język" value="Polski" onPress={() => {}} />);
    expect(textOf(html)).toEqual(['Język', 'Polski']);
    expect(html).toMatch(/<span style="[^"]*color:#6B6385">Polski<\/span><svg data-icon="ChevronRight" stroke="#6B6385"/);
    expect(html).toMatch(/<\/svg><\/div>$/);
  });

  it('a link without a value shows only its label and the chevron', () => {
    const html = render(<ListRow kind="link" label="Panel administratora" onPress={() => {}} />);
    expect(textOf(html)).toEqual(['Panel administratora']);
    expect(html).toContain('data-icon="ChevronRight"');
  });

  it('a link puts the leading element first and the hint under the label', () => {
    const html = render(
      <ListRow kind="link" label="Jan" hint="jan@example.com" leading={<b>avatar</b>} onPress={() => {}} />,
    );
    expect(textOf(html)).toEqual(['avatar', 'Jan', 'jan@example.com']);
    expect(html).toMatch(/<span style="font-size:13px;color:#6B6385">jan@example.com<\/span>/);
  });

  it('a destructive action is a centred red label with no chevron', () => {
    const html = render(<ListRow kind="action" tone="destructive" label="Wyloguj się" onPress={() => {}} />);
    expect(rowStyle(html)).toContain('justify-content:center');
    expect(html).toMatch(/<span style="[^"]*text-align:center;color:#F04438">Wyloguj się<\/span>/);
    expect(html).not.toContain('data-icon');
  });

  it('a default action is a centred label in the primary colour', () => {
    const html = render(<ListRow kind="action" tone="default" label="Archiwizuj grupę" onPress={() => {}} />);
    expect(html).toMatch(/<span style="[^"]*text-align:center;color:#7C3AED">Archiwizuj grupę<\/span>/);
  });

  it('a loading action swaps its label for a spinner', () => {
    const html = render(<ListRow kind="action" tone="destructive" label="Wyloguj się" loading onPress={() => {}} />);
    expect(html).toContain('<progress>');
    expect(html).not.toContain('Wyloguj się');
  });

  it('every row keeps at least a 44pt touch target', () => {
    const link = render(<ListRow kind="link" label="Motyw" onPress={() => {}} />);
    const action = render(<ListRow kind="action" tone="default" label="Wyloguj się" onPress={() => {}} />);
    for (const html of [link, action]) {
      const minHeight = Number(rowStyle(html).match(/min-height:(\d+)px/)?.[1]);
      expect(minHeight).toBeGreaterThanOrEqual(44);
    }
  });
});

describe('ListGroup', () => {
  const separator = /<div style="height:0.5px;background-color:#E7E1F7"><\/div>/g;

  it('puts a hairline between rows, none around them, and skips rows that are null', () => {
    const html = render(
      <ListGroup>
        <ListRow kind="link" label="Prywatność reklam" onPress={() => {}} />
        {null}
        <ListRow kind="link" label="O aplikacji" value="1.0.0" onPress={() => {}} />
      </ListGroup>,
    );
    expect(html.match(separator)).toHaveLength(1);
    expect(textOf(html)).toEqual(['Prywatność reklam', 'O aplikacji', '1.0.0']);
  });

  it('renders nothing when every row is null', () => {
    expect(
      render(
        <ListGroup>
          {null}
          {false}
        </ListGroup>,
      ),
    ).toBe('');
  });

  it('is a rounded card on the surface', () => {
    const html = render(
      <ListGroup>
        <ListRow kind="link" label="Język" onPress={() => {}} />
      </ListGroup>,
    );
    expect(html).toMatch(/^<div style="[^"]*border-radius:24px;background-color:#FFFFFF">/);
    expect(html).not.toMatch(separator);
  });
});
