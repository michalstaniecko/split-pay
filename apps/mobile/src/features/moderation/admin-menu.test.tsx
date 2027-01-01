import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('@/test/native-stub')).icon);
vi.mock('@/lib/api', () => ({ api: {} }));
vi.mock('@/features/photos/photos-query', () => ({ photoKeys: {} }));
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => ({ count: (value: number) => `[${value}]` }) }));

const { AdminMenuList } = await import('./admin-menu');
const { moderationKeys } = await import('./moderation-query');

function renderMenu({ reports, feedback }: { reports: number; feedback: number }) {
  i18n.activate('pl');
  const queryClient = new QueryClient();
  queryClient.setQueryData(moderationKeys.reports(), Array(reports).fill({}));
  queryClient.setQueryData(moderationKeys.feedback(), { canSendToGitHub: true, feedback: Array(feedback).fill({}) });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider i18n={i18n}>
        <AdminMenuList onOpen={vi.fn()} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe('admin panel menu', () => {
  it('lists every section, with how many reports and feedback wait', () => {
    const html = renderMenu({ reports: 3, feedback: 2 });
    for (const label of [
      'Zgłoszenia',
      'Opinie użytkowników',
      'Zablokowane konta',
      'Konta bez reklam',
      'Powiadomienia w aplikacji',
      'Zużycie AI',
      'Dziennik działań',
    ]) {
      expect(html).toContain(label);
    }
    expect(html).toContain('[3]');
    expect(html).toContain('[2]');
  });

  it('shows no count when nothing waits', () => {
    expect(renderMenu({ reports: 0, feedback: 0 })).not.toContain('[');
  });
});
