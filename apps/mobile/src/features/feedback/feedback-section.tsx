import { useLingui } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { openURL } from 'expo-linking';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';
import { type AdminFeedback, adminFeedbackMutations, adminFeedbackQuery } from './feedback-query';
import { IssueEditor } from './issue-editor';
import { useFeedbackKindLabels } from './use-feedback-kind-labels';

const PLATFORM_NAMES = { ios: 'iOS', android: 'Android', web: 'web' };

/** Users' feedback in the admin panel: read it, send it to GitHub Issues or dismiss it. */
export function FeedbackSection() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const query = useQuery(adminFeedbackQuery());
  const mutations = adminFeedbackMutations(useQueryClient());
  const sendToGitHub = useMutation(mutations.sendToGitHub);
  const dismiss = useMutation(mutations.dismiss);
  const [editingId, setEditingId] = useState<string | null>(null);

  const edit = (feedbackId: string | null) => {
    sendToGitHub.reset();
    setEditingId(feedbackId);
  };
  const confirmDismiss = async (feedbackId: string) => {
    const confirmed = await confirmAction({
      title: t`Odrzucić opinię?`,
      message: t`Zniknie z panelu i nie trafi do GitHub.`,
      confirmLabel: t`Odrzuć opinię`,
      cancelLabel: t`Anuluj`,
    });
    if (confirmed) dismiss.mutate(feedbackId);
  };
  const created = sendToGitHub.data?.issue;

  return (
    <>
      <Text style={styles.heading}>{t`Opinie użytkowników`}</Text>
      {query.isPending ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {query.isError ? (
        <View style={styles.card}>
          <Text style={styles.error}>{t`Nie udało się wczytać opinii.`}</Text>
          <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void query.refetch()} />
        </View>
      ) : null}
      {created ? (
        <View style={styles.card}>
          <Text style={styles.text}>{t`Utworzono issue #${created.number}.`}</Text>
          <Button variant="secondary" label={t`Otwórz w GitHub`} onPress={() => void openURL(created.url)} />
        </View>
      ) : null}
      {query.data?.canSendToGitHub === false ? (
        <Text style={styles.muted}>{t`Wysyłanie do GitHub jest wyłączone: na serwerze brakuje tokenu.`}</Text>
      ) : null}
      {query.data?.feedback.length === 0 ? <Text style={styles.muted}>{t`Brak nowych opinii.`}</Text> : null}
      {query.data?.feedback.map((item) => (
        <View key={item.id} style={styles.card}>
          <FeedbackSummary item={item} />
          {editingId === item.id ? (
            <IssueEditor
              message={item.message}
              sending={sendToGitHub.isPending}
              failed={sendToGitHub.isError}
              onSend={(issue) =>
                sendToGitHub.mutate({ feedbackId: item.id, issue }, { onSuccess: () => setEditingId(null) })
              }
              onCancel={() => edit(null)}
            />
          ) : (
            <>
              {query.data.canSendToGitHub ? (
                <Button label={t`Wyślij do GitHub…`} disabled={sendToGitHub.isPending} onPress={() => edit(item.id)} />
              ) : null}
              <Button
                variant="secondary"
                label={t`Odrzuć opinię`}
                loading={dismiss.isPending && dismiss.variables === item.id}
                onPress={() => void confirmDismiss(item.id)}
              />
              {dismiss.isError && dismiss.variables === item.id ? (
                <Text style={styles.error}>{t`Nie udało się. Spróbuj ponownie.`}</Text>
              ) : null}
            </>
          )}
        </View>
      ))}
    </>
  );
}

function FeedbackSummary({ item }: { item: AdminFeedback }) {
  const { t } = useLingui();
  const format = useFormatters();
  const kindLabels = useFeedbackKindLabels();
  const build = item.platform && item.appVersion ? ` · ${PLATFORM_NAMES[item.platform]} ${item.appVersion}` : '';
  return (
    <>
      <Text style={styles.title}>{kindLabels[item.kind]}</Text>
      <Text style={styles.text} selectable>
        {item.message}
      </Text>
      <Text style={styles.muted}>
        {format.dateTime(item.createdAt)}
        {build}
      </Text>
      <Text style={styles.muted} selectable>
        {t`Opinia od: ${item.authorEmail}`}
      </Text>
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
