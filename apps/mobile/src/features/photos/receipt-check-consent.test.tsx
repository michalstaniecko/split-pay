import { I18nProvider } from '@lingui/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';

const stored = vi.hoisted(() => new Map<string, string>());
const flags = vi.hoisted(() => ({ receiptCheck: true }));
const confirmAction = vi.hoisted(() => vi.fn<(options: { message?: string }) => Promise<boolean>>());
vi.mock('@/lib/device-storage', () => ({
  deviceStorage: { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) },
}));
vi.mock('@/features/flags/feature-flags', () => ({ useFeatureFlags: () => flags }));
vi.mock('@/lib/confirm', () => ({ confirmAction }));

const { useReceiptCheckConsent } = await import('./receipt-check-consent');

function consentAsker(): () => Promise<boolean> {
  let ask: (() => Promise<boolean>) | undefined;
  function Probe() {
    ask = useReceiptCheckConsent();
    return null;
  }
  i18n.activate('pl');
  render(
    <I18nProvider i18n={i18n}>
      <Probe />
    </I18nProvider>,
  );
  return ask!;
}

describe('useReceiptCheckConsent', () => {
  beforeEach(() => {
    stored.clear();
    flags.receiptCheck = true;
    confirmAction.mockReset();
  });

  it('names who gets the photo and asks only until the consent is given', async () => {
    const ask = consentAsker();
    confirmAction.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect(await ask()).toBe(false);
    expect(await ask()).toBe(true);
    expect(await ask()).toBe(true);
    expect(confirmAction).toHaveBeenCalledTimes(2);
    expect(confirmAction.mock.calls[0]?.[0].message).toContain('OVHcloud');
  });

  it('asks nothing where photos are not checked', async () => {
    flags.receiptCheck = false;
    expect(await consentAsker()()).toBe(true);
    expect(confirmAction).not.toHaveBeenCalled();
  });
});
