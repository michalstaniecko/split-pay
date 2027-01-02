import { I18nProvider } from '@lingui/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.2.0' } } }));
vi.mock('expo-linking', () => ({ openURL: vi.fn() }));
vi.mock('@/features/legal/legal-pages', () => ({ legalPageUrl: () => 'https://example.com' }));

const STAGING_NOTICE = 'Wersja testowa: łączy się z API staging, nie z produkcją.';

async function renderAbout(apiUrl: string) {
  vi.resetModules();
  vi.stubEnv('EXPO_PUBLIC_API_URL', apiUrl);
  const { AboutSection } = await import('./about-section');
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <AboutSection />
    </I18nProvider>,
  );
}

describe('AboutSection', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('says that a staging build talks to the staging API', async () => {
    expect(await renderAbout('https://api-stage.splitpay.on.ihumbak.website')).toContain(STAGING_NOTICE);
  });

  it('says nothing of the kind in a production build', async () => {
    expect(await renderAbout('https://api.tabwick.app')).not.toContain(STAGING_NOTICE);
  });
});
