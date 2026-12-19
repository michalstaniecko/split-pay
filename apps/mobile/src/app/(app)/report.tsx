import { useLingui } from '@lingui/react/macro';
import { REPORT_DETAILS_MAX_LENGTH, REPORT_REASONS, type ReportReason } from '@split-pay/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { FormScrollView } from '@/components/form-scroll-view';
import { TextInput } from '@/components/text-input';
import { Button } from '@/components/button';
import { type ReportParams, type ReportTarget, reportTarget } from '@/features/moderation/moderation';
import { useReport } from '@/features/moderation/moderation-query';
import { closeSheet } from '@/lib/close-sheet';

/**
 * "Zgłoś" (#27, #220, DSA, App Store 1.2): a reason and optional details for a
 * receipt photo or an avatar, an entry, a member or a group, sent to the
 * admins (`reportTarget` reads what from the params). Opened from the receipt
 * viewer, a member's avatar and the member sheet, the entry detail and Group info.
 */
export default function ReportSheet() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const target = reportTarget(useLocalSearchParams<ReportParams>());
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const report = useReport();

  const copy: Record<ReportTarget['kind'], { title: string; thanks: string }> = {
    photo: { title: t`Zgłoś zdjęcie`, thanks: t`Administrator sprawdzi to zdjęcie i w razie potrzeby je usunie.` },
    entry: { title: t`Zgłoś wpis`, thanks: t`Administrator sprawdzi ten wpis i w razie potrzeby ukryje jego tytuł.` },
    member: { title: t`Zgłoś osobę`, thanks: t`Administrator sprawdzi tę osobę i w razie potrzeby ukryje jej imię lub zablokuje konto.` },
    group: { title: t`Zgłoś grupę`, thanks: t`Administrator sprawdzi tę grupę i w razie potrzeby ukryje jej nazwę.` },
  };
  const { title, thanks } = copy[target?.kind ?? 'photo'];

  const labels: Record<ReportReason, string> = {
    illegal: t`Treści nielegalne`,
    sexual: t`Nagość lub treści seksualne`,
    violence: t`Przemoc lub drastyczne treści`,
    harassment: t`Nękanie lub mowa nienawiści`,
    privacy: t`Narusza czyjąś prywatność`,
    spam: t`Spam`,
    other: t`Inny powód`,
  };

  if (report.isSuccess) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t`Dziękujemy za zgłoszenie`}</Text>
        <Text style={styles.text}>{thanks}</Text>
        <Button label={t`Zamknij`} onPress={closeSheet} />
      </View>
    );
  }

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>{t`Zgłoszenie trafi do administratorów aplikacji. Zgłaszana osoba nie dostanie powiadomienia.`}</Text>
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={t`Powód zgłoszenia`}>
        {REPORT_REASONS.map((value) => {
          const selected = value === reason;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setReason(value)}
              style={[styles.option, selected && styles.optionSelected]}>
              <Text style={[styles.text, selected && styles.labelSelected]}>{labels[value]}</Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        value={details}
        onChangeText={setDetails}
        placeholder={t`Szczegóły (opcjonalnie)`}
        accessibilityLabel={t`Szczegóły (opcjonalnie)`}
        placeholderTextColor={theme.colors.textMuted}
        maxLength={REPORT_DETAILS_MAX_LENGTH}
        multiline
        style={styles.input}
      />
      {report.isError ? <Text style={styles.error}>{t`Nie udało się wysłać zgłoszenia. Spróbuj ponownie.`}</Text> : null}
      <Button
        label={t`Wyślij zgłoszenie`}
        disabled={!reason || !target}
        loading={report.isPending}
        onPress={() => reason && target && report.mutate({ ...target, reason, details })}
      />
      <Button variant="secondary" label={t`Anuluj`} onPress={closeSheet} />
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
  options: {
    gap: theme.space(2),
  },
  option: {
    paddingVertical: theme.space(3),
    paddingHorizontal: theme.space(4),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
  },
  labelSelected: {
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  input: {
    minHeight: 80,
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
