import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';
import type { GroupDetail } from './groups-query';

const { history } = vi.hoisted(() => ({ history: { data: undefined as unknown[] | undefined } }));
vi.mock('react-native', async () => (await import('../../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../../test/native-stub')).icon);
vi.mock('expo-router', () => ({ router: {} }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: history.data, refetch: vi.fn() }) }));
vi.mock('@/lib/use-refresh-on-focus', () => ({ useRefreshOnFocus: () => {} }));
vi.mock('../history/history-query', () => ({ historyQuery: () => ({}) }));

const { GroupInfoLinks } = await import('./group-info-links');

const group = { id: 'g1', name: 'Mazury', local: false, archivedAt: null } as unknown as GroupDetail;

function renderLinks(shown: GroupDetail = group, changes?: number) {
  history.data = changes === undefined ? undefined : Array.from({ length: changes }, () => ({}));
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <GroupInfoLinks group={shown} />
    </I18nProvider>,
  );
}

const textOf = (html: string) => html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean);

describe('GroupInfoLinks', () => {
  it('a synced group shows the link as active, Stats, and how many changes the history has', () => {
    expect(textOf(renderLinks(group, 12))).toEqual(['Link grupy', 'Aktywny', 'Statystyki', 'Historia zmian', '12 zmian']);
  });

  it.each([
    [1, '1 zmiana'],
    [3, '3 zmiany'],
    [0, '0 zmian'],
  ])('%i changes read "%s"', (changes, summary) => {
    expect(textOf(renderLinks(group, changes)).at(-1)).toBe(summary);
  });

  it('the history row has no count until the history loads', () => {
    expect(textOf(renderLinks(group)).slice(-2)).toEqual(['Statystyki', 'Historia zmian']);
  });

  it('an archived group has no group link row, nobody can join it', () => {
    const archived = { ...group, archivedAt: '2026-12-01T00:00:00.000Z' } as GroupDetail;
    expect(textOf(renderLinks(archived, 2))).toEqual(['Statystyki', 'Historia zmian', '2 zmiany']);
  });

  it('a local group has none of the rows, and no empty card (ADR-0021)', () => {
    expect(renderLinks({ ...group, local: true } as GroupDetail, 5)).toBe('');
  });
});
