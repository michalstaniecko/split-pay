import { useLingui } from '@lingui/react/macro';
import { FEEDBACK_KINDS, FEEDBACK_MESSAGE_MAX_LENGTH, type FeedbackKind } from '@split-pay/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { FormScrollView } from '@/components/form-scroll-view';
import { RadioOptions } from '@/components/radio-options';
import { TextInput } from '@/components/text-input';
import { isDailyFeedbackLimit, sendFeedbackMutation } from '@/features/feedback/feedback-query';
import { useFeedbackKindLabels } from '@/features/feedback/use-feedback-kind-labels';
import { closeSheet } from '@/lib/close-sheet';

/** "Podziel się opinią", from Profile: what to add, change or fix in the app, sent to the admins. */
export default function FeedbackSheet() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const kindLabels = useFeedbackKindLabels();
  const [kind, setKind] = useState<FeedbackKind | null>(null);
  const [message, setMessage] = useState('');
  const send = useMutation(sendFeedbackMutation());

  if (send.isSuccess) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t`Dziękujemy za opinię`}</Text>
        <Text style={styles.text}>{t`Przeczytamy ją i weźmiemy pod uwagę przy kolejnych wersjach.`}</Text>
        <Button label={t`Zamknij`} onPress={closeSheet} />
      </View>
    );
  }

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t`Podziel się opinią`}</Text>
      <Text style={styles.hint}>{t`Jaką opcję dodać? Co zmienić? Co mogłoby działać lepiej?`}</Text>
      <RadioOptions
        label={t`Rodzaj opinii`}
        options={FEEDBACK_KINDS.map((value) => ({ value, label: kindLabels[value] }))}
        selected={kind}
        onSelect={setKind}
      />
      <TextInput
        value={message}
        onChangeText={setMessage}
        placeholder={t`Twoja opinia`}
        accessibilityLabel={t`Twoja opinia`}
        placeholderTextColor={theme.colors.textMuted}
        maxLength={FEEDBACK_MESSAGE_MAX_LENGTH}
        multiline
        style={styles.input}
      />
      <Text style={styles.hint}>
        {t`Treść możemy opublikować na liście zadań projektu w GitHub, bez Twojej nazwy i adresu e-mail. Nie wpisuj w niej danych osobowych.`}
      </Text>
      {send.isError ? (
        <Text style={styles.error}>
          {isDailyFeedbackLimit(send.error)
            ? t`To już wszystkie opinie na dziś. Spróbuj ponownie jutro.`
            : t`Nie udało się wysłać opinii. Spróbuj ponownie.`}
        </Text>
      ) : null}
      <Button
        label={t`Wyślij opinię`}
        disabled={!kind || !message.trim()}
        loading={send.isPending}
        onPress={() => kind && send.mutate({ kind, message })}
      />
      <Button variant="tertiary" label={t`Anuluj`} onPress={closeSheet} />
    </FormScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingBottom: theme.space(8),
    backgroundColor: theme.colors.background,
  },
  title: {
    fontSize: theme.font.sizeLg,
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
  input: {
    minHeight: 120,
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
    textAlign: 'auto',
    textAlignVertical: 'top',
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
