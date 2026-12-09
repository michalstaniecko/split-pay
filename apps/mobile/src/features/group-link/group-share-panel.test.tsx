import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';

const share = vi.fn(() => Promise.resolve({ action: 'sharedAction' }));
const setStringAsync = vi.fn(() => Promise.resolve(true));
const buttons: { label: string; onPress: () => void }[] = [];

vi.mock('react-native', async () => ({ ...(await import('../../test/native-stub')).reactNative, Share: { share } }));
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('expo-clipboard', () => ({ setStringAsync }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ isPending: false, isError: false, data: { token: 'abc' } }) }));
vi.mock('./group-link-query', () => ({ groupLinkQuery: () => ({}) }));
vi.mock('../../lib/web-url', () => ({ webUrl: 'https://tabwick.app' }));
vi.mock('../../components/button', () => ({
  Button: (props: { label: string; onPress: () => void }) => {
    buttons.push(props);
    return <button type="button">{props.label}</button>;
  },
}));

const { GroupSharePanel } = await import('./group-share-panel');

function renderPanel() {
  buttons.length = 0;
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <GroupSharePanel groupId="g1" groupName="Mazury" />
    </I18nProvider>,
  );
}

const button = (label: string) => {
  const found = buttons.find((b) => b.label === label);
  if (!found) throw new Error(`No button "${label}"`);
  return found;
};

describe('GroupSharePanel (share sheet)', () => {
  it('shows the QR code, the URL, copying and sending an invite, without revoking', () => {
    const html = renderPanel();
    expect(html).toMatch(/^<div style="gap:8px">/);
    expect(html).toContain('role="image"');
    expect(html).toContain('https://tabwick.app/g/abc');
    expect(html).toContain('Kopiuj link');
    expect(html).toContain('Wyślij zaproszenie');
    expect(html).not.toContain('Unieważnij link');
  });

  it('copies the URL', () => {
    renderPanel();
    button('Kopiuj link').onPress();
    expect(setStringAsync).toHaveBeenCalledWith('https://tabwick.app/g/abc');
  });

  it('sends an invite naming the group, with the URL', () => {
    renderPanel();
    button('Wyślij zaproszenie').onPress();
    expect(share).toHaveBeenCalledWith({ message: 'Dołącz do grupy „Mazury” w Tabwick: https://tabwick.app/g/abc' });
  });
});
