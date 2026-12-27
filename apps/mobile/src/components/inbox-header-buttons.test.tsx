import { I18nProvider } from '@lingui/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../i18n/i18n';
import { render } from '../test/native-stub';

const { session } = vi.hoisted(() => ({ session: { data: null as unknown } }));
vi.mock('react-native', async () => (await import('../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../test/native-stub')).icon);
vi.mock('expo-router', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: undefined, refetch: vi.fn() }) }));
vi.mock('@/features/activity/activity-query', () => ({ activityLatestQuery: () => ({}), useActivityUnread: () => false }));
vi.mock('@/features/photos/member-avatar', () => ({ MemberAvatar: () => null }));
vi.mock('@/features/photos/photos-query', () => ({ myAvatarQuery: () => ({}) }));
vi.mock('@/lib/auth-client', () => ({ authClient: { useSession: () => session } }));
vi.mock('@/lib/use-refresh-on-focus', () => ({ useRefreshOnFocus: () => {} }));

const { InboxHeaderButtons } = await import('./inbox-header-buttons');

function buttons(data: unknown) {
  session.data = data;
  i18n.activate('pl');
  const html = render(
    <I18nProvider i18n={i18n}>
      <InboxHeaderButtons />
    </I18nProvider>,
  );
  return [...html.matchAll(/href="([^"]+)".*?aria-label="([^"]+)"/g)].map(([, href, label]) => [href, label]);
}

describe('InboxHeaderButtons', () => {
  it('opens people, activity and the profile', () => {
    expect(buttons({ user: { name: 'Ania', email: '' } })).toEqual([
      ['/people', 'Osoby'],
      ['/activity', 'Aktywność'],
      ['/profile', 'Profil'],
    ]);
  });

  it('opens only settings without an account', () => {
    expect(buttons(null)).toEqual([['/settings', 'Ustawienia']]);
  });
});
