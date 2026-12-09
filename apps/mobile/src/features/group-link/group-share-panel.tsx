import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Share, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { webUrl } from '@/lib/web-url';
import { groupLinkUrl } from './group-link';
import { groupLinkQuery } from './group-link-query';
import { QrCode } from './qr-code';

const COPIED_MS = 2000;

export interface GroupSharePanelProps {
  groupId: string;
  /** Goes into the prefilled invite message. */
  groupName: string;
  /** Shown below the share actions once the group link has loaded (Group info puts revoking here). */
  children?: ReactNode;
}

/**
 * Sharing a group's group link (ADR-0009): its QR code to show in person, the
 * URL, "Kopiuj link" and "Wyślij zaproszenie" (the system share sheet with a
 * prefilled invite message). Free of route params and sheet chrome, so the
 * share sheet, Group info and other screens can embed it. Only for a synced,
 * unarchived group: a local group has no group link.
 */
export function GroupSharePanel({ groupId, groupName, children }: GroupSharePanelProps) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const link = useQuery(groupLinkQuery(groupId));
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  if (link.isPending) return <ActivityIndicator color={theme.colors.primary} />;
  if (link.isError) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>{t`Nie udało się wczytać linku grupy.`}</Text>
        <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void link.refetch()} />
      </View>
    );
  }

  const url = groupLinkUrl(link.data.token, webUrl);
  const sendInvite = () =>
    void Share.share({ message: t`Dołącz do grupy „${groupName}” w Tabwick: ${url}` }).catch(() => undefined);
  const copy = async () => {
    await Clipboard.setStringAsync(url);
    setCopied(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.muted}>{t`Z tym linkiem można dołączyć do grupy.`}</Text>
      <QrCode value={url} label={t`Kod QR linku grupy`} />
      <Text style={styles.url} selectable numberOfLines={2}>
        {url}
      </Text>
      <View accessibilityLiveRegion="polite">
        <Button variant="secondary" label={copied ? t`Skopiowano` : t`Kopiuj link`} onPress={() => void copy()} />
      </View>
      <Button label={t`Wyślij zaproszenie`} onPress={sendInvite} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.space(2),
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  url: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
    textAlign: 'center',
  },
}));
