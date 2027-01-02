import { I18nProvider } from '@lingui/react';
import type { PremiumStatus } from '@split-pay/shared';
import { describe, expect, it, vi } from 'vitest';
import { createFormatters } from '@/i18n/formatters';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';
import type { PremiumPanelProps } from './premium-panel';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('@/test/native-stub')).icon);
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => createFormatters('pl') }));

const { PremiumPanel } = await import('./premium-panel');

function renderPanel(status: Partial<PremiumStatus>, props: Partial<PremiumPanelProps> = {}) {
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <PremiumPanel
        status={{ access: 'none', endsAt: null, trialAvailable: true, ...status }}
        price={{ kind: 'offered', price: '29,99 zł' }}
        removesAds={false}
        running={null}
        notice={null}
        canRestore
        onAction={() => {}}
        {...props}
      />
    </I18nProvider>,
  )
    .replaceAll('<!-- -->', '')
    .replaceAll('\u00a0', ' ');
}

describe('PremiumPanel', () => {
  it('says before the trial how long it is, what ends with it and what full access costs (App Store 3.1.1)', () => {
    const html = renderPanel({});
    expect(html).toContain('Zacznij 14 dni za darmo');
    expect(html).toContain('funkcje premium się wyłączą');
    expect(html).toContain('Pełny dostęp kosztuje 29,99 zł');
    expect(html).toContain('Przywróć zakup');
  });

  it('offers only the purchase during and after the trial', () => {
    const during = renderPanel({ access: 'trial', endsAt: '2027-01-16T12:00:00.000Z', trialAvailable: false });
    const after = renderPanel({ trialAvailable: false });
    expect(during).toContain('16');
    expect(after).toContain('okres próbny się skończył');
    for (const html of [during, after]) {
      expect(html).not.toContain('Zacznij');
      expect(html).toContain('Kup pełny dostęp');
    }
  });

  it('sells nothing to someone who has bought it', () => {
    const html = renderPanel({ access: 'purchased' });
    expect(html).toContain('Masz pełny dostęp na stałe.');
    expect(html).not.toContain('Kup pełny dostęp');
    expect(html).not.toContain('Przywróć zakup');
  });

  it('keeps the trial when nothing can be bought', () => {
    const html = renderPanel({}, { price: { kind: 'unavailable' }, canRestore: false });
    expect(html).toContain('Zacznij 14 dni za darmo');
    expect(html).toContain('Zakup jest teraz niedostępny');
    expect(html).not.toContain('Kup pełny dostęp');
  });

  it('names the missing ads only where the app shows them', () => {
    expect(renderPanel({})).not.toContain('Bez reklam');
    expect(renderPanel({}, { removesAds: true })).toContain('Bez reklam');
  });
});
