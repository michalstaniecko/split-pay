import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';

vi.mock('react-native', async () => (await import('../../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('@/i18n/use-formatters', async () => {
  const { createFormatters } = await import('../../i18n/formatters');
  return { useFormatters: () => createFormatters('pl') };
});

const { InboxRowBalance } = await import('./inbox-row-balance');

function renderBalance(balance: number) {
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <InboxRowBalance balance={balance} baseCurrency="PLN" />
    </I18nProvider>,
  );
}

const textOf = (html: string) =>
  html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean).map((s) => s.replace(/\s/g, ' '));

const POSITIVE = '#12B76A';
const NEGATIVE = '#F04438';

describe('InboxRowBalance', () => {
  it('shows what I owe without a sign, in the negative colour', () => {
    const html = renderBalance(-4_620);
    expect(textOf(html)).toEqual(['46,20 zł', 'do oddania']);
    expect(html).toContain(NEGATIVE);
  });

  it('shows what I am owed in the positive colour', () => {
    const html = renderBalance(16_450);
    expect(textOf(html)).toEqual(['164,50 zł', 'należy ci się']);
    expect(html).toContain(POSITIVE);
  });

  it('shows only that a zero balance is settled', () => {
    expect(textOf(renderBalance(0))).toEqual(['rozliczone']);
  });
});
