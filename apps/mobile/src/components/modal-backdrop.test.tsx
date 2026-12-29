import { I18nProvider } from '@lingui/react';
import { Text } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../i18n/i18n';
import { render } from '../test/native-stub';

vi.mock('react-native', async () => (await import('../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);

const { ModalBackdrop } = await import('./modal-backdrop');

describe('ModalBackdrop', () => {
  it('keeps the content outside the close button, so VoiceOver can reach it', () => {
    i18n.activate('pl');
    const html = render(
      <I18nProvider i18n={i18n}>
        <ModalBackdrop onClose={() => {}}>
          <Text>Edytuj</Text>
        </ModalBackdrop>
      </I18nProvider>,
    );
    expect(html).toMatch(/<div role="button" aria-label="Zamknij"[^>]*><\/div><span[^>]*>Edytuj<\/span>/);
  });
});
