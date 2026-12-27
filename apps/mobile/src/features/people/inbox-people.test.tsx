import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';
import type { PeopleView, PersonView } from './people';

const { people } = vi.hoisted(() => ({ people: { data: undefined as unknown } }));
vi.mock('react-native', async () => (await import('../../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../../test/native-stub')).icon);
vi.mock('expo-router', () => ({ router: {} }));
vi.mock('@/features/photos/member-avatar', () => ({ MemberAvatar: () => null }));
vi.mock('@/i18n/use-formatters', () => ({
  useFormatters: () => ({
    amount: (minor: number, currency: string) => `${minor} ${currency}`,
    spokenAmount: (minor: number, currency: string) => `${minor} ${currency}`,
  }),
}));
vi.mock('@/lib/use-refresh-on-focus', () => ({ useRefreshOnFocus: () => {} }));
vi.mock('./people-query', () => ({ usePeople: () => ({ data: people.data, refetch: vi.fn() }) }));

const { InboxPeople } = await import('./inbox-people');

const person = (name: string, nets: [string, number][]): PersonView => ({
  userId: name,
  name,
  avatarUrl: null,
  pinned: true,
  groups: [],
  uncounted: [],
  balances: nets.map(([currency, net]) => ({ currency, net, groups: [] })),
});

function renderPeople(data?: Partial<PeopleView>) {
  people.data = data && { everyone: data.pinned ?? [], pinned: [], withoutAccount: [], ...data };
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <InboxPeople />
    </I18nProvider>,
  );
}

const textOf = (html: string) => html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean);

describe('InboxPeople', () => {
  it('is absent while people are unknown (offline, an older API) and when nobody can be pinned', () => {
    expect(renderPeople()).toBe('');
    expect(renderPeople({ everyone: [], withoutAccount: ['Marek'] })).toBe('');
  });

  it('invites to pin the first person', () => {
    const text = textOf(renderPeople({ everyone: [person('Kasia', [])], pinned: [] }));
    expect(text).toEqual([
      'Osoby',
      'Przypnij osobę',
      'Zobacz jedno saldo z kimś, z kim dzielisz kilka grup.',
      'Grupy',
    ]);
  });

  it('does not call a person settled when a group could not be counted', () => {
    const uncounted = [{ groupId: 'g' }] as unknown as PersonView['uncounted'];
    const html = renderPeople({ pinned: [{ ...person('Kasia', []), uncounted }] });
    expect(textOf(html)).toContain('nie policzono');
    expect(html).not.toContain('rozliczon');
  });

  it('shows each pinned person with the direction and amount per currency', () => {
    const html = renderPeople({
      pinned: [person('Kasia', [['PLN', 7_830], ['EUR', 1_800]]), person('Tomek', [['PLN', -6_400]]), person('Ola', [])],
    });
    expect(textOf(html)).toEqual([
      'Osoby', 'Wszystkie',
      'Kasia', 'Oddaje ci', '+7830 PLN', '+1800 EUR',
      'Tomek', 'Oddajesz', '−6400 PLN',
      'Ola', 'Saldo', 'rozliczone',
      'Przypnij osobę',
      'Grupy',
    ]);
    expect(html).toContain('aria-label="Tomek: do oddania 6400 PLN"');
  });
});
