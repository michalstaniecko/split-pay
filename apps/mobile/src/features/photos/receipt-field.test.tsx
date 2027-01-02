import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('@/test/native-stub')).icon);
vi.mock('expo-image', () => ({ Image: () => <img alt="" /> }));
vi.mock('./pick-photo', () => ({ pickPhoto: vi.fn() }));
vi.mock('./receipt-check-consent', () => ({ useReceiptCheckConsent: () => async () => true }));
vi.mock('./ask-photo-source', () => ({ askPhotoSource: vi.fn() }));

const { ReceiptActions } = await import('./receipt-field');

const PHOTO_URI = 'file:///receipt.jpg';

function renderActions(props: { previewUri?: string | null; error?: string; onSplitAmounts?: () => void } = {}) {
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <ReceiptActions
        previewUri={props.previewUri === undefined ? PHOTO_URI : props.previewUri}
        error={props.error ?? null}
        onChoose={() => {}}
        onRemove={() => {}}
        onSplitAmounts={props.onSplitAmounts}
      />
    </I18nProvider>,
  );
}

describe('ReceiptActions', () => {
  it('offers changing, removing and viewing the photo', () => {
    const html = renderActions();
    expect(html).toContain('Zmień zdjęcie');
    expect(html).toContain('Usuń zdjęcie');
    expect(html).toContain('Pokaż całe zdjęcie');
  });

  it('offers amounts on the photo only where the form can use them and the photo is known', () => {
    expect(renderActions({ onSplitAmounts: () => {} })).toContain('Rozpisz kwoty na zdjęciu');
    expect(renderActions()).not.toContain('Rozpisz kwoty na zdjęciu');
    expect(renderActions({ previewUri: null, onSplitAmounts: () => {} })).not.toContain('Rozpisz kwoty na zdjęciu');
  });

  it('says why the photo was not added or sent', () => {
    expect(renderActions({ error: 'Nie udało się wysłać zdjęcia.' })).toContain('Nie udało się wysłać zdjęcia.');
  });
});
