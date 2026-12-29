import { useLingui } from '@lingui/react/macro';
import { type AppNotice, type NoticeStatus, noticeStatus } from '@split-pay/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';
import { NoticeEditor } from './notice-editor';
import { emptyNoticeForm, noticeFormOf } from './notice-form';
import { type AdminNotice, adminNoticesQuery, noticeMutations } from './notices-query';

type Editing = { noticeId: string | null };

/** In-app notices in the admin panel (#240, ADR-0033): add, edit and end them. */
export function NoticesSection() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const notices = useQuery(adminNoticesQuery());
  const queryClient = useQueryClient();
  const { save: saveOptions, end: endOptions } = noticeMutations(queryClient);
  const save = useMutation(saveOptions);
  const end = useMutation(endOptions);
  const [editing, setEditing] = useState<Editing | null>(null);

  const edit = (next: Editing | null) => {
    save.reset();
    setEditing(next);
  };
  const editor = (noticeId: string | null, notice?: AppNotice) => (
    <NoticeEditor
      initial={notice ? noticeFormOf(notice) : emptyNoticeForm()}
      saving={save.isPending}
      failed={save.isError}
      onSave={(saved) => save.mutate({ noticeId, notice: saved }, { onSuccess: () => setEditing(null) })}
      onCancel={() => edit(null)}
    />
  );
  const confirmEnd = async (noticeId: string) => {
    const confirmed = await confirmAction({
      title: t`Zakończyć powiadomienie?`,
      message: t`Aplikacje przestaną je pokazywać w ciągu godziny.`,
      confirmLabel: t`Zakończ`,
      cancelLabel: t`Anuluj`,
    });
    if (confirmed) end.mutate(noticeId);
  };

  return (
    <>
      <Text style={styles.heading}>{t`Powiadomienia w aplikacji`}</Text>
      {notices.isPending ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {notices.isError ? (
        <View style={styles.card}>
          <Text style={styles.error}>{t`Nie udało się wczytać powiadomień.`}</Text>
          <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void notices.refetch()} />
        </View>
      ) : null}
      {notices.data?.length === 0 ? <Text style={styles.muted}>{t`Brak powiadomień.`}</Text> : null}
      {notices.data?.map((item) => (
        <View key={item.id} style={styles.card}>
          {item.notice && editing?.noticeId === item.id ? (
            editor(item.id, item.notice)
          ) : (
            <NoticeCard
              item={item}
              ending={end.isPending && end.variables === item.id}
              endFailed={end.isError && end.variables === item.id}
              onEdit={() => edit({ noticeId: item.id })}
              onEnd={() => void confirmEnd(item.id)}
            />
          )}
        </View>
      ))}
      {!notices.isSuccess ? null : editing?.noticeId === null ? (
        <View style={styles.card}>{editor(null)}</View>
      ) : (
        <Button variant="secondary" label={t`Dodaj powiadomienie`} onPress={() => edit({ noticeId: null })} />
      )}
    </>
  );
}

function NoticeCard({
  item: { id, notice },
  ending,
  endFailed,
  onEdit,
  onEnd,
}: {
  item: AdminNotice;
  ending: boolean;
  endFailed: boolean;
  onEdit: () => void;
  onEnd: () => void;
}) {
  const { t } = useLingui();
  const statuses: Record<NoticeStatus, string> = {
    scheduled: t`Zaplanowane`,
    active: t`Aktywne`,
    ended: t`Zakończone`,
  };
  const status = notice ? noticeStatus(notice, new Date()) : null;
  return (
    <>
      {notice && status ? (
        <>
          <Text style={styles.title}>{notice.text.en.title}</Text>
          <Text style={styles.text}>{notice.text.en.body}</Text>
          <Text style={styles.muted}>{statuses[status]}</Text>
          <NoticeAudience notice={notice} />
        </>
      ) : (
        <Text style={styles.error}>{t`Nieprawidłowe powiadomienie. Żadna aplikacja go nie pokazuje.`}</Text>
      )}
      <Text style={styles.muted} selectable>
        {id}
      </Text>
      {notice ? <Button variant="secondary" label={t`Edytuj`} onPress={onEdit} /> : null}
      {notice && status !== 'ended' ? (
        <Button variant="destructive" label={t`Zakończ`} loading={ending} onPress={onEnd} />
      ) : null}
      {endFailed ? <Text style={styles.error}>{t`Nie udało się. Spróbuj ponownie.`}</Text> : null}
    </>
  );
}

const PLATFORM_NAMES = { ios: 'iOS', android: 'Android' };

/** Which app versions see the notice, and when. */
function NoticeAudience({ notice }: { notice: AppNotice }) {
  const { t } = useLingui();
  const format = useFormatters();
  const platforms = notice.platforms.map((platform) => PLATFORM_NAMES[platform]).join(', ');
  const { minVersion, maxVersion } = notice;
  const versions = minVersion ? t`wersje od ${minVersion} do ${maxVersion}` : t`wersje do ${maxVersion}`;
  const from = notice.startsAt ? format.dateTime(notice.startsAt) : null;
  const until = notice.endsAt ? format.dateTime(notice.endsAt) : null;
  return (
    <>
      <Text style={styles.muted}>
        {platforms} · {versions}
      </Text>
      {from ? <Text style={styles.muted}>{t`Od: ${from}`}</Text> : null}
      {until ? <Text style={styles.muted}>{t`Do: ${until}`}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  heading: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
  card: {
    gap: theme.space(2),
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  title: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
