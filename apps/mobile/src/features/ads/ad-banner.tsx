import { useLingui } from '@lingui/react/macro';
import { useIsFocused } from 'expo-router';
import { type ReactNode, useEffect, useReducer, useState } from 'react';
import { AppState, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { useAdsCanRequest } from './ad-consent';
import { adsSdk, useAdsSdkState } from './ads-sdk';
import { type BannerSlot, bannerSlot, INITIAL_BANNER_SLOT } from './banner-slot';
import { useAdsAllowed } from './use-ads-allowed';

/** Where a banner sits; it names the slot's `testID` (`ad-banner-<placement>`). Only the inbox has one (#138). */
export type AdPlacement = 'inbox';

/**
 * One anchored adaptive AdMob banner (#138, ADR-0027), shown only while ads are allowed for
 * this person, consent allows requests and the SDK is ready. The slot stays collapsed until an
 * ad loads, and collapses again on an error, which is not reported (no fill is normal): it
 * retries quietly with a backoff, only while the screen is focused and the app is active.
 * The request carries no content URL, keywords or user data (privacy policy).
 */
export function AdBanner({ placement }: { placement: AdPlacement }) {
  const allowed = useAdsAllowed();
  const canRequest = useAdsCanRequest();
  const sdkState = useAdsSdkState();
  return allowed && canRequest && sdkState === 'ready' ? <LoadingBanner placement={placement} /> : null;
}

function LoadingBanner({ placement }: { placement: AdPlacement }) {
  const [slot, dispatch] = useReducer(bannerSlot, INITIAL_BANNER_SLOT);
  const focused = useIsFocused();
  const active = useAppActive();
  const banner = adsSdk.banner();

  useEffect(() => {
    if (slot.retryInMs === null || !focused || !active) return;
    const timer = setTimeout(() => dispatch({ type: 'retry' }), slot.retryInMs);
    return () => clearTimeout(timer);
  }, [slot.retryInMs, slot.failures, focused, active]);

  if (!banner) return null;
  const { BannerAd, BannerAdSize } = banner;
  return (
    <AdBannerSlot placement={placement} slot={slot}>
      <BannerAd
        key={slot.request}
        unitId={adsSdk.bannerUnitId()}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={({ height }) => dispatch({ type: 'loaded', height })}
        onSizeChange={({ height }) => dispatch({ type: 'resized', height })}
        onAdFailedToLoad={() => dispatch({ type: 'failed' })}
      />
    </AdBannerSlot>
  );
}

/**
 * The banner's slot: collapsed (height 0, no background) until the ad has loaded, then the
 * ad's height with a hairline on top and the bottom safe-area inset below the ad.
 */
export function AdBannerSlot({
  placement,
  slot,
  children,
}: {
  placement: AdPlacement;
  slot: BannerSlot;
  children: ReactNode;
}) {
  const { t } = useLingui();
  const insets = useSafeAreaInsets();
  const shown = slot.height > 0;
  return (
    <View
      testID={`ad-banner-${placement}`}
      accessibilityLabel={t`Reklama`}
      style={shown ? [styles.shown, { paddingBottom: insets.bottom }] : styles.collapsed}>
      <View style={shown ? [styles.ad, { height: slot.height }] : undefined}>{children}</View>
    </View>
  );
}

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  return active;
}

const styles = StyleSheet.create((theme) => ({
  collapsed: {
    height: 0,
    overflow: 'hidden',
  },
  shown: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  ad: {
    alignItems: 'center',
    overflow: 'hidden',
  },
}));
