import { useLingui } from '@lingui/react/macro';
import { PREMIUM_FEATURES, PREMIUM_TRIAL_DAYS, type PremiumFeature, type PremiumStatus } from '@split-pay/shared';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { useFormatters } from '@/i18n/use-formatters';

interface Benefit {
  title: string;
  description?: string;
}

function usePremiumBenefits({ removesAds }: { removesAds: boolean }): Benefit[] {
  const { t } = useLingui();
  const features: Record<PremiumFeature, Benefit> = {
    receipt_reading: {
      title: t`Odczyt paragonów przez AI`,
      description: t`Robisz zdjęcie, a pozycje i kwoty wpisują się same.`,
    },
  };
  return [...PREMIUM_FEATURES.map((feature) => features[feature]), ...(removesAds ? [{ title: t`Bez reklam` }] : [])];
}

/** `unavailable`: this build or the store has nothing to sell now. */
export type PremiumPrice = { kind: 'loading' } | { kind: 'unavailable' } | { kind: 'offered'; price: string };
export type PremiumAction = 'trial' | 'buy' | 'restore';

export interface PremiumPanelProps {
  status: PremiumStatus;
  price: PremiumPrice;
  /** The app shows ads, so losing them is worth naming. */
  removesAds: boolean;
  /** The action in progress; the others wait for it. */
  running: PremiumAction | null;
  /** What came of the last action, when it needs saying. */
  notice: { tone: 'info' | 'error'; text: string } | null;
  canRestore: boolean;
  onAction: (action: PremiumAction) => void;
}

/** What premium gives, the state of my access, and the ways to get it: the free trial, buying, restoring. */
export function PremiumPanel({ status, price, removesAds, running, notice, canRestore, onAction }: PremiumPanelProps) {
  const { t } = useLingui();
  const format = useFormatters();
  const { theme } = useUnistyles();
  const benefits = usePremiumBenefits({ removesAds });
  const ends = status.endsAt ? format.day(status.endsAt) : null;
  const offersTrial = status.access === 'none' && status.trialAvailable;
  const offersPurchase = status.access === 'none' || status.access === 'trial';

  const state = (() => {
    switch (status.access) {
      case 'purchased':
      case 'granted':
        return ends ? t`Masz pełny dostęp do ${ends}.` : t`Masz pełny dostęp na stałe.`;
      case 'trial':
        return t`Korzystasz za darmo do ${ends}. Potem funkcje premium się wyłączą, a zapisane wydatki zostaną.`;
      case 'none':
        return offersTrial
          ? t`Wypróbuj za darmo przez ${PREMIUM_TRIAL_DAYS} dni. Potem funkcje premium się wyłączą, a zapisane wydatki zostaną. Nic nie zapłacisz, dopóki nie kupisz pełnego dostępu.`
          : t`Twój darmowy okres próbny się skończył.`;
    }
  })();
  const button = (action: PremiumAction) => ({
    loading: running === action,
    disabled: running !== null,
    onPress: () => onAction(action),
  });

  return (
    <>
      <Text style={styles.title} accessibilityRole="header">{t`Tabwick Premium`}</Text>
      <View style={styles.benefits}>
        {benefits.map(({ title, description }) => (
          <View key={title} style={styles.benefit}>
            <Icon name="Check" color={theme.colors.primary} />
            <View style={styles.benefitText}>
              <Text style={styles.benefitTitle}>{title}</Text>
              {description ? <Text style={styles.hint}>{description}</Text> : null}
            </View>
          </View>
        ))}
      </View>
      <Text style={styles.text}>{state}</Text>
      {offersPurchase && price.kind === 'offered' ? (
        <Text style={styles.text}>{t`Pełny dostęp kosztuje ${price.price}. Płacisz raz, bez abonamentu.`}</Text>
      ) : null}
      {offersPurchase && price.kind === 'unavailable' ? (
        <Text style={styles.hint}>{t`Zakup jest teraz niedostępny. Spróbuj ponownie później.`}</Text>
      ) : null}
      {notice ? <Text style={notice.tone === 'error' ? styles.error : styles.text}>{notice.text}</Text> : null}
      {offersTrial ? <Button label={t`Zacznij ${PREMIUM_TRIAL_DAYS} dni za darmo`} {...button('trial')} /> : null}
      {offersPurchase && price.kind !== 'unavailable' ? (
        <Button
          variant={offersTrial ? 'secondary' : 'primary'}
          label={t`Kup pełny dostęp`}
          {...button('buy')}
          loading={running === 'buy' || price.kind === 'loading'}
        />
      ) : null}
      {offersPurchase && canRestore ? (
        <Button variant="tertiary" label={t`Przywróć zakup`} {...button('restore')} />
      ) : null}
      {offersPurchase ? (
        <Text style={styles.hint}>
          {t`Zakup jest przypisany do Twojego konta Tabwick i działa na iPhonie i Androidzie.`}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  title: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  benefits: {
    gap: theme.space(3),
  },
  benefit: {
    flexDirection: 'row',
    gap: theme.space(3),
  },
  benefitText: {
    flex: 1,
    gap: theme.space(0.5),
  },
  benefitTitle: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
