import { useLingui } from '@lingui/react/macro';
import * as Sentry from '@sentry/react-native';
import type { PremiumStatus } from '@split-pay/shared';
import { onlineManager, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { openURL } from 'expo-linking';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { FormScrollView } from '@/components/form-scroll-view';
import { useFeatureFlags } from '@/features/flags/feature-flags';
import { legalPageUrl } from '@/features/legal/legal-pages';
import { type BuyResult, premiumMutations, premiumOfferQuery } from './premium-actions';
import { type PremiumAction, PremiumPanel, type PremiumPanelProps, type PremiumPrice } from './premium-panel';
import { storePurchases } from './store-purchases';

/** Tabwick Premium (ADR-0037): the free trial and the one-time purchase, each started only by a tap here. */
export function PremiumScreen({ userId, status, onClose }: { userId: string; status: PremiumStatus; onClose: () => void }) {
  const { t, i18n } = useLingui();
  const queryClient = useQueryClient();
  const { ads } = useFeatureFlags();
  const offer = useQuery(premiumOfferQuery(userId));
  const mutations = premiumMutations(queryClient, userId);
  const startTrial = useMutation(mutations.startTrial);
  const buy = useMutation(mutations.buy);
  const restore = useMutation(mutations.restore);
  const [notice, setNotice] = useState<PremiumPanelProps['notice']>(null);

  const fail = (text: string) => (error: unknown) => {
    if (onlineManager.isOnline()) Sentry.captureException(error, { tags: { feature: 'premium' } });
    setNotice({ tone: 'error', text });
  };
  const buyNotices: Record<BuyResult, string | null> = {
    purchased: null,
    cancelled: null,
    pending: t`Sklep czeka na potwierdzenie płatności. Dostęp włączy się, gdy ją zaksięguje.`,
    unconfirmed: t`Zakup się udał. Dostęp włączy się w ciągu kilku minut.`,
  };
  const run = (action: PremiumAction) => {
    setNotice(null);
    switch (action) {
      case 'trial':
        return startTrial.mutate(undefined, { onError: fail(t`Nie udało się zacząć okresu próbnego. Spróbuj ponownie.`) });
      case 'buy':
        return buy.mutate(undefined, {
          onSuccess: (result) => {
            const text = buyNotices[result];
            if (text) setNotice({ tone: 'info', text });
          },
          onError: fail(t`Nie udało się kupić. Spróbuj ponownie.`),
        });
      case 'restore':
        return restore.mutate(undefined, {
          onSuccess: (result) => {
            if (result === 'nothing_to_restore') {
              setNotice({ tone: 'info', text: t`Na tym koncie sklepu nie ma zakupu do przywrócenia.` });
            }
          },
          onError: fail(t`Nie udało się przywrócić zakupu. Spróbuj ponownie.`),
        });
    }
  };
  const running = startTrial.isPending ? 'trial' : buy.isPending ? 'buy' : restore.isPending ? 'restore' : null;

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      <PremiumPanel
        status={status}
        price={priceOf(offer)}
        removesAds={ads}
        running={running}
        notice={notice}
        canRestore={storePurchases.available}
        onAction={run}
      />
      <View style={styles.links}>
        <Text style={styles.link} accessibilityRole="link" onPress={() => void openURL(legalPageUrl('terms', i18n.locale))}>
          {t`Regulamin`}
        </Text>
        <Text style={styles.link} accessibilityRole="link" onPress={() => void openURL(legalPageUrl('privacy', i18n.locale))}>
          {t`Polityka prywatności`}
        </Text>
      </View>
      <Button variant="tertiary" label={t`Zamknij`} onPress={onClose} />
    </FormScrollView>
  );
}

function priceOf(offer: { data: { price: string } | null | undefined; isFetching: boolean }): PremiumPrice {
  if (offer.data) return { kind: 'offered', price: offer.data.price };
  return offer.isFetching ? { kind: 'loading' } : { kind: 'unavailable' };
}

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingBottom: theme.space(8),
    backgroundColor: theme.colors.background,
  },
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.space(4),
  },
  link: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.primary,
    textDecorationLine: 'underline',
    paddingVertical: theme.space(1),
  },
}));
