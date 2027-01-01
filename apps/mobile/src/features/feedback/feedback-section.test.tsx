import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';
import type { AdminFeedback } from './feedback-query';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('expo-linking', () => ({ openURL: vi.fn() }));
vi.mock('@/lib/api', () => ({ api: {} }));
vi.mock('@/lib/confirm', () => ({ confirmAction: vi.fn() }));
vi.mock('@/features/photos/photos-query', () => ({ photoKeys: {} }));
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => ({ dateTime: (value: string) => value }) }));
vi.mock('@/components/text-input', () => ({ TextInput: () => <input /> }));

const { FeedbackSection } = await import('./feedback-section');
const { adminFeedbackQuery } = await import('./feedback-query');

const item: AdminFeedback = {
  id: '00000000-0000-4000-8000-000000000001',
  kind: 'feature',
  message: 'Eksport do CSV',
  platform: 'ios',
  appVersion: '1.2.0',
  createdAt: '2027-01-01T10:00:00.000Z',
  authorEmail: 'ania@example.com',
};

function renderSection(data: { canSendToGitHub: boolean; feedback: AdminFeedback[] }) {
  i18n.activate('pl');
  const queryClient = new QueryClient();
  queryClient.setQueryData(adminFeedbackQuery().queryKey, data);
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider i18n={i18n}>
        <FeedbackSection />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe('FeedbackSection', () => {
  it('shows the feedback with its kind, app build and author, and offers both decisions', () => {
    const html = renderSection({ canSendToGitHub: true, feedback: [item] });
    for (const text of ['Nowa opcja', 'Eksport do CSV', 'iOS 1.2.0', 'ania@example.com', 'Wyślij do GitHub…', 'Odrzuć opinię']) {
      expect(html).toContain(text);
    }
  });

  it('offers only dismissing, and says why, when the API has no GitHub token', () => {
    const html = renderSection({ canSendToGitHub: false, feedback: [item] });
    expect(html).toContain('Wysyłanie do GitHub jest wyłączone');
    expect(html).not.toContain('Wyślij do GitHub…');
    expect(html).toContain('Odrzuć opinię');
  });
});
