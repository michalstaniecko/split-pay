import { useLingui } from '@lingui/react/macro';
import { formatBankAccount, hasPayoutDetails } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { memberPayoutDetailsQuery } from './balances-query';

/** How long "Skopiowano" replaces a copy button's label. */
const COPIED_MS = 2000;

/** The recipient's payout details with copy buttons (or why there are none). */
export function PayoutDetailsBox({ groupId, memberId }: { groupId: string; memberId: string }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const details = useQuery(memberPayoutDetailsQuery(groupId, memberId));
  return (
    <>
      <Text style={styles.heading}>{t`Dane do spłaty`}</Text>
      {details.isPending ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : details.isError ? (
        <View style={styles.box}>
          <Text style={styles.muted}>{t`Nie udało się wczytać danych do spłaty.`}</Text>
          <Pressable accessibilityRole="button" onPress={() => void details.refetch()}>
            <Text style={styles.link}>{t`Spróbuj ponownie`}</Text>
          </Pressable>
        </View>
      ) : !hasPayoutDetails(details.data) ? (
        <Text style={styles.muted}>{t`Brak danych do spłaty. Zapytaj o nie bezpośrednio.`}</Text>
      ) : (
        <View style={styles.box}>
          {details.data.bankAccount ? (
            <CopyRow
              label={t`Numer konta`}
              value={formatBankAccount(details.data.bankAccount)}
              copyValue={details.data.bankAccount}
            />
          ) : null}
          {details.data.blikPhone ? (
            <CopyRow label={t`Telefon BLIK`} value={details.data.blikPhone} copyValue={details.data.blikPhone} />
          ) : null}
        </View>
      )}
    </>
  );
}

/**
 * A payout detail with a copy button. `copyValue` is what lands in the
 * clipboard (no grouping spaces, so banking apps accept it).
 */
function CopyRow({ label, value, copyValue }: { label: string; value: string; copyValue: string }) {
  const { t } = useLingui();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(copyValue);
    setCopied(true);
  };
  return (
    <View style={styles.row}>
      <View style={styles.detail} accessible accessibilityLabel={`${label}: ${value}`}>
        <Text style={styles.muted}>{label}</Text>
        <Text style={styles.value} selectable>
          {value}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t`Kopiuj: ${label}`}
        accessibilityLiveRegion="polite"
        onPress={() => void copy()}
        style={({ pressed }) => [styles.copy, pressed && styles.pressed]}>
        <Text style={styles.copyLabel}>{copied ? t`Skopiowano` : t`Kopiuj`}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  heading: {
    marginTop: theme.space(2),
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  box: {
    gap: theme.space(2),
    padding: theme.space(4),
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    // A wrapping row packs its line to the top (alignContent defaults to flex-start
    // in Yoga); centre it so the content sits mid-row within minHeight.
    alignContent: 'center',
    gap: theme.space(2),
    minHeight: 48,
  },
  detail: {
    flex: 1,
    minWidth: 160,
    gap: theme.space(0.5),
  },
  value: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  copy: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  copyLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  link: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.primary,
  },
}));
