import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { RemovedAfterReportNotice } from '@/features/moderation/removed-after-report-notice';
import { photoCacheKey } from './member-avatar';
import { receiptsQuery } from './photos-query';

/**
 * The receipt photo in the entry detail sheet; tap opens the full-screen
 * viewer. A receipt an admin removed after a report says so, and so does my
 * photo waiting for an admin (ADR-0038); nothing for an entry without a receipt.
 */
export function ReceiptPhoto({ groupId, entryId }: { groupId: string; entryId: string }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const receipts = useQuery(receiptsQuery(groupId));
  const receipt = receipts.data?.get(entryId);
  const removedByReport = useQuery({
    ...receiptsQuery(groupId),
    select: (data) => data.removedByReport.includes(entryId),
  }).data;

  if (receipts.isPending) return <ActivityIndicator color={theme.colors.primary} />;
  if (receipts.isError) return <Text style={styles.muted}>{t`Nie udało się wczytać zdjęcia paragonu.`}</Text>;
  if (removedByReport) {
    return (
      <View style={styles.section}>
        <Text style={styles.title}>{t`Paragon`}</Text>
        <RemovedAfterReportNotice />
      </View>
    );
  }
  if (!receipt) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{t`Paragon`}</Text>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={t`Zdjęcie paragonu`}
        accessibilityHint={t`Otwiera zdjęcie na pełnym ekranie`}
        onPress={() => router.push({ pathname: '/groups/[groupId]/receipt', params: { groupId, entryId } })}
        style={({ pressed }) => pressed && styles.pressed}>
        <Image
          source={{ uri: receipt.url, cacheKey: photoCacheKey(receipt.url) }}
          style={styles.photo}
          contentFit="cover"
          transition={150}
        />
      </Pressable>
      {receipt.underReview ? (
        <Text style={styles.muted}>
          {t`To zdjęcie nie wygląda na paragon, więc przekazaliśmy je do moderatora. Do czasu decyzji jest widoczne w grupie.`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    gap: theme.space(2),
  },
  title: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  pressed: {
    opacity: 0.8,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
