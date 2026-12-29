import { I18nProvider } from '@lingui/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render } from '../../test/native-stub';

vi.mock('react-native', async () => (await import('../../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);

const { FirstSteps } = await import('./first-steps');
const { EmptyConversation } = await import('./empty-conversation');
const { HowItWorks } = await import('./how-it-works');

const renderInPolish = (element: ReactElement) => render(<I18nProvider i18n={i18n}>{element}</I18nProvider>);

beforeEach(() => i18n.activate('pl'));

describe('FirstSteps', () => {
  it('leads from a group through people to an expense', () => {
    const html = renderInPolish(<FirstSteps signedIn />);
    const positions = ['Utwórz grupę', 'Dodaj osoby', 'Dodaj wydatek'].map((title) => html.indexOf(title));
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('offers the group link right away only when signed in', () => {
    expect(renderInPolish(<FirstSteps signedIn />)).toContain('Wyślij link albo wpisz imiona.');
    const signedOut = renderInPolish(<FirstSteps signedIn={false} />);
    expect(signedOut).not.toContain('Wyślij link');
    expect(signedOut).toContain('zaloguj się przed utworzeniem grupy');
  });
});

describe('EmptyConversation', () => {
  it('says who pays, how it is split and where to change that', () => {
    const html = renderInPolish(<EmptyConversation archived={false} />);
    expect(html).toContain('płacisz Ty, i podzielimy po równo');
    expect(html).toContain('Stuknij „+”');
  });

  it('offers nothing to add in an archived group', () => {
    const html = renderInPolish(<EmptyConversation archived />);
    expect(html).toContain('Brak wpisów');
    expect(html).not.toContain('Wpisz');
  });
});

describe('HowItWorks', () => {
  it('tells how to share a group and connect a person with an account', () => {
    const html = renderInPolish(<HowItWorks />);
    expect(html).toContain('ikonę udostępniania');
    expect(html).toContain('loguje się swoim e-mailem');
    expect(html).toContain('„Wyślij link” przy jej imieniu');
  });

  it('covers groups, people, expenses, corrections and settling up', () => {
    const html = renderInPolish(<HowItWorks />);
    for (const title of ['Grupa', 'Osoby', 'Wydatek', 'Poprawki', 'Rozliczenie']) expect(html).toContain(title);
    expect(html).toContain('Tabwick nie wysyła pieniędzy');
  });
});
