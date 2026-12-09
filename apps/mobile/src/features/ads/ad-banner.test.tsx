import { I18nProvider } from '@lingui/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../i18n/i18n';
import { render as renderToString } from '../../test/native-stub';
import { bannerSlot, INITIAL_BANNER_SLOT } from './banner-slot';

const gate = vi.hoisted(() => ({ allowed: true, canRequest: true, sdk: 'ready' as string }));
const bannerProps = vi.hoisted(() => [] as Record<string, unknown>[]);

vi.mock('react-native', async () => ({
  ...(await import('../../test/native-stub')).reactNative,
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => {} }) },
}));
vi.mock('react-native-unistyles', async () => (await import('../../test/native-stub')).unistyles);
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }) }));
vi.mock('expo-router', () => ({ useIsFocused: () => true }));
vi.mock('./use-ads-allowed', () => ({ useAdsAllowed: () => gate.allowed }));
vi.mock('./ad-consent', () => ({ useAdsCanRequest: () => gate.canRequest }));
vi.mock('./ads-sdk', () => ({
  useAdsSdkState: () => gate.sdk,
  adsSdk: {
    bannerUnitId: () => 'test-unit',
    banner: () => ({
      BannerAd: (props: Record<string, unknown>) => {
        bannerProps.push(props);
        return <ins data-unit={String(props.unitId)} data-size={String(props.size)} />;
      },
      BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' },
    }),
  },
}));

const { AdBanner, AdBannerSlot } = await import('./ad-banner');

function render(element: ReactElement): string {
  i18n.activate('pl');
  return renderToString(<I18nProvider i18n={i18n}>{element}</I18nProvider>);
}

beforeEach(() => {
  Object.assign(gate, { allowed: true, canRequest: true, sdk: 'ready' });
  bannerProps.length = 0;
});

describe('AdBanner', () => {
  it('renders nothing while ads are not allowed for this person', () => {
    gate.allowed = false;
    expect(render(<AdBanner placement="inbox" />)).toBe('');
  });

  it('renders nothing until consent allows ad requests', () => {
    gate.canRequest = false;
    expect(render(<AdBanner placement="inbox" />)).toBe('');
  });

  it('renders nothing until the SDK is ready', () => {
    gate.sdk = 'initializing';
    expect(render(<AdBanner placement="inbox" />)).toBe('');
  });

  it('requests an anchored adaptive banner in a collapsed slot before it loads', () => {
    const html = render(<AdBanner placement="inbox" />);
    expect(html).toContain('data-testid="ad-banner-inbox"');
    expect(html).toContain('aria-label="Reklama"');
    expect(html).toMatch(/data-testid="ad-banner-inbox"[^>]*style="height:0;overflow:hidden"/);
    expect(html).not.toContain('background-color');
    expect(html).toContain('<ins data-unit="test-unit" data-size="ANCHORED_ADAPTIVE_BANNER">');
  });

  it('passes no request options, so no content URL, keywords or user data reach Google', () => {
    render(<AdBanner placement="inbox" />);
    expect(Object.keys(bannerProps[0]).sort()).toEqual(['onAdFailedToLoad', 'onAdLoaded', 'onSizeChange', 'size', 'unitId']);
  });
});

describe('AdBannerSlot', () => {
  it('shows at the loaded ad height, with the bottom inset below the ad and a hairline on top', () => {
    const html = render(
      <AdBannerSlot placement="inbox" slot={bannerSlot(INITIAL_BANNER_SLOT, { type: 'loaded', height: 50 })}>
        <ins />
      </AdBannerSlot>,
    );
    // Fresh light border: #E7E1F7.
    expect(html).toContain('height:50px');
    expect(html).toContain('padding-bottom:34px');
    expect(html).toContain('border-top-color:#E7E1F7');
  });

  it('collapses again after an error', () => {
    const failed = bannerSlot(bannerSlot(INITIAL_BANNER_SLOT, { type: 'loaded', height: 50 }), { type: 'failed' });
    const html = render(
      <AdBannerSlot placement="inbox" slot={failed}>
        <ins />
      </AdBannerSlot>,
    );
    expect(html).toMatch(/data-testid="ad-banner-inbox"[^>]*style="height:0;overflow:hidden"/);
    expect(html).not.toContain('padding-bottom');
    expect(html).not.toContain('border-top');
  });
});
