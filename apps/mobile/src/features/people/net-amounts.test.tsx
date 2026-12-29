import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';
import type { PersonView } from './people';

const money = (minor: number, currency: string) => `${minor} ${currency}`;
vi.mock('react-native', async () => (await import('../../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => ({ amount: money }) }));

const { NetAmounts } = await import('./net-amounts');
const { personLabel } = await import('./person-label');

const person = (nets: [string, number][], uncounted: PersonView['uncounted'] = []) => ({
  name: 'Kasia',
  balances: nets.map(([currency, net]) => ({ currency, net, groups: [] })),
  uncounted,
});

function shown(who: ReturnType<typeof person>) {
  i18n.activate('pl');
  const html = render(
    <I18nProvider i18n={i18n}>
      <NetAmounts person={who} />
    </I18nProvider>,
  );
  return { text: html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean), spoken: personLabel(who, money) };
}

describe('the balance with a person in a list', () => {
  it('has a signed amount per currency, read out as who owes whom', () => {
    expect(shown(person([['PLN', 7_830], ['EUR', -1_800]]))).toEqual({
      text: ['+7830 PLN', '−1800 EUR'],
      spoken: 'Kasia: należy ci się 7830 PLN, do oddania 1800 EUR',
    });
  });

  it('is settled only when every group could be counted', () => {
    const broken = [{ groupId: 'g' }] as unknown as PersonView['uncounted'];
    expect(shown(person([]))).toEqual({ text: ['rozliczone'], spoken: 'Kasia: rozliczono' });
    expect(shown(person([], broken))).toEqual({ text: ['nie policzono'], spoken: 'Kasia: nie policzono salda' });
  });
});
