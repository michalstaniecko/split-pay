import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../i18n/i18n';
import { render } from '../test/native-stub';

vi.mock('react-native', async () => (await import('../test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../test/native-stub')).icon);

const { ReportLink } = await import('./report-link');

function renderLink() {
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <ReportLink label="Zgłoś wpis" onPress={() => {}} />
    </I18nProvider>,
  );
}

// Fresh light: textMuted #6B6385, sizeSm 13.
describe('ReportLink', () => {
  it('is a small, muted button with a flag before its label', () => {
    expect(renderLink()).toMatch(
      /^<div role="button" style="[^"]*"><svg data-icon="Flag" width="13" stroke="#6B6385"[^>]*><\/svg><span style="font-size:13px;color:#6B6385">Zgłoś wpis<\/span><\/div>$/,
    );
  });

  it('is centred, unfilled and keeps a 44pt touch target', () => {
    const style = renderLink().match(/^<div role="button" style="([^"]*)"/)?.[1] ?? '';
    expect(style).toContain('align-self:center');
    expect(style).toContain('min-height:44px');
    expect(style).not.toContain('background-color');
    expect(style).not.toContain('border');
  });
});
