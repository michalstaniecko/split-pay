import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { RemovedAfterReportNotice } from '@/features/moderation/removed-after-report-notice';
import { photoCacheKey } from './member-avatar';
import { receiptsQuery } from './photos-query';

/**
 * The receipt photo in the entry detail sheet; tap opens the full-screen
 * viewer. A receipt an admin removed after a report says so; nothing for an
 * entry without a receipt.
 */
export function ReceiptPhoto({ groupId, entryId }: { groupId: string; entryId: string }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const receipts = useQuery(receiptsQuery(groupId));
  const receipt = receipts.data?.get(entryId);
  const [aspectRatio, setAspectRatio] = useState(PORTRAIT_RECEIPT);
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
          style={[styles.photo, { aspectRatio }]}
          contentFit="contain"
          onLoad={({ source }) => setAspectRatio(source.width / source.height)}
          transition={150}
        />
      </Pressable>
    </View>
  );
}

/** Until the photo loads: a typical receipt is taller than wide. */
const PORTRAIT_RECEIPT = 3 / 4;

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
    maxHeight: 480,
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
