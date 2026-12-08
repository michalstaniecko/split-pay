import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';

vi.mock('react-native', async () => (await import('../../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../../test/native-stub')).icon);

const { AddPeopleBanner } = await import('./add-people-banner');

describe('AddPeopleBanner', () => {
  it('says I am alone in the group and offers adding people', () => {
    i18n.activate('pl');
    const html = render(
      <I18nProvider i18n={i18n}>
        <AddPeopleBanner onPress={() => undefined} />
      </I18nProvider>,
    );
    expect(html).toContain('role="button"');
    expect(html).toContain('data-icon="UserPlus"');
    expect(html).toContain('W tej grupie jesteś tylko ty');
    expect(html).toContain('Dodaj osoby');
  });
});
