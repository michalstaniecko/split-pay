import { useLingui } from '@lingui/react/macro';
import type { AppNotice } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { openURL } from 'expo-linking';
import { useSyncExternalStore } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { appConfigQuery } from '@/features/app-update/app-config-query';
import { thisBuildStorePage } from '@/features/app-update/this-build';
import { useLocale } from '@/i18n/locale-provider';
import { deviceStorage } from '@/lib/device-storage';
import { createDismissedNotices, noticeCopy, visibleNotices } from './notices';

const dismissedNotices = createDismissedNotices(deviceStorage);

/**
 * In-app notices from the API (ADR-0033), placed above the inbox's group list:
 * its banners, and a modal shown once. Plain text with an optional button.
 */
export function InboxNotices() {
  const notices = useQuery(appConfigQuery()).data?.notices ?? [];
  const dismissed = useSyncExternalStore(dismissedNotices.subscribe, dismissedNotices.ids, dismissedNotices.ids);
  const { banners, modal } = visibleNotices(notices, dismissed);
  return (
    <>
      {banners.map((notice) => (
        <NoticeBanner key={notice.id} notice={notice} />
      ))}
      {modal ? <NoticeModal key={modal.id} notice={modal} /> : null}
    </>
  );
}

/** The notice's text in the app's language and its button: the store page or a web link. */
function useNoticeContent(notice: AppNotice) {
  const { t } = useLingui();
  const { locale } = useLocale();
  const copy = noticeCopy(notice, locale);
  const url = notice.action === 'store' ? thisBuildStorePage : notice.action?.url;
  const label = copy.actionLabel ?? (notice.action === 'store' ? t`Zaktualizuj` : t`Otwórz`);
  return { copy, action: url ? { label, open: () => void openURL(url) } : undefined };
}

function NoticeBanner({ notice }: { notice: AppNotice }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const { copy, action } = useNoticeContent(notice);
  return (
    <View style={styles.banner} accessibilityRole="summary">
      <View style={styles.bannerText}>
        <Text style={styles.title}>{copy.title}</Text>
        <Text style={styles.body}>{copy.body}</Text>
        {action ? (
          <Pressable
            accessibilityRole="link"
            onPress={action.open}
            hitSlop={8}
            style={({ pressed }) => pressed && styles.pressed}>
            <Text style={styles.link}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {notice.dismissible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t`Zamknij`}
          onPress={() => dismissedNotices.dismiss(notice.id)}
          hitSlop={12}
          style={({ pressed }) => pressed && styles.pressed}>
          <Icon name="X" size={theme.font.sizeMd} color={theme.colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

function NoticeModal({ notice }: { notice: AppNotice }) {
  const { t } = useLingui();
  const { copy, action } = useNoticeContent(notice);
  const close = () => dismissedNotices.dismiss(notice.id);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.modalTitle} accessibilityRole="header">
            {copy.title}
          </Text>
          <Text style={styles.body}>{copy.body}</Text>
          {action ? (
            <Button
              label={action.label}
              onPress={() => {
                close();
                action.open();
              }}
            />
          ) : null}
          <Button variant={action ? 'secondary' : 'primary'} label={t`Zamknij`} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create((theme) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space(3),
    paddingVertical: theme.space(3),
    paddingHorizontal: theme.space(4),
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  bannerText: {
    flex: 1,
    gap: theme.space(1),
  },
  title: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  body: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
  },
  link: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.space(6),
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  card: {
    gap: theme.space(3),
    padding: theme.space(5),
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
}));
