import { I18nProvider } from '@lingui/react';
import { createRequire } from 'node:module';
import type { ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';

// Rendered on the server with the native pieces and the query stubbed: the
// test checks what the gate shows for whom, not how it looks.
const { me, openDownloadApp, buttons } = vi.hoisted(() => ({
  me: { current: {} as Record<string, unknown> },
  openDownloadApp: vi.fn(),
  buttons: [] as { label: string; onPress: () => void }[],
}));
vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  ActivityIndicator: () => <progress />,
}));
vi.mock('react-native-unistyles', () => ({
  StyleSheet: { create: () => ({}) },
  useUnistyles: () => ({ theme: { colors: { primary: 'blue' } } }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => me.current,
  useQueryClient: () => ({ clear: vi.fn() }),
}));
vi.mock('@/features/profile/me-query', () => ({ meQuery: () => ({ queryKey: ['me'] }) }));
vi.mock('@/features/web-view/web-footer', () => ({ openDownloadApp }));
vi.mock('@/lib/auth-client', () => ({ authClient: { signOut: vi.fn() } }));
vi.mock('@/components/button', () => ({
  Button: (props: (typeof buttons)[number]) => {
    buttons.push(props);
    return <button type="button">{props.label}</button>;
  },
}));

const { AdminGate } = await import('./admin-gate');
// The app has no @types/react-dom; only `renderToString` is used.
const { renderToString } = createRequire(import.meta.url)('react-dom/server') as {
  renderToString: (element: ReactElement) => string;
};

function render(data: { isAdmin: boolean; email: string }) {
  me.current = { isPending: false, isError: false, data };
  i18n.activate('pl');
  return renderToString(
    <I18nProvider i18n={i18n}>
      <AdminGate>
        <p>admin panel</p>
      </AdminGate>
    </I18nProvider>,
  );
}

describe('AdminGate (admin panel on the web)', () => {
  beforeEach(() => {
    buttons.length = 0;
    vi.clearAllMocks();
  });

  it('shows a non-admin only the no-access screen, with sign-out and the app download', () => {
    const html = render({ isAdmin: false, email: 'ania@example.com' });
    expect(html).toContain('Panel administratora jest dostępny tylko dla administratorów.');
    expect(html).not.toContain('admin panel');
    expect(buttons.map((b) => b.label)).toEqual(['Pobierz aplikację', 'Wyloguj się']);
    expect(buttons[0]!.onPress).toBe(openDownloadApp);
  });

  it('shows an admin the panel', () => {
    const html = render({ isAdmin: true, email: 'admin@example.com' });
    expect(html).toContain('admin panel');
    expect(html).not.toContain('tylko dla administratorów');
    expect(buttons).toEqual([]);
  });
});
