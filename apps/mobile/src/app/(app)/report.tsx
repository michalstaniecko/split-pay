import { useLingui } from '@lingui/react/macro';
import { REPORT_DETAILS_MAX_LENGTH, REPORT_REASONS, type ReportReason } from '@split-pay/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { FormScrollView } from '@/components/form-scroll-view';
import { TextInput } from '@/components/text-input';
import { Button } from '@/components/button';
import { useReport } from '@/features/moderation/moderation-query';
import { type ReportTarget, reportTargetFromParams } from '@/features/moderation/report-target';
import { closeSheet } from '@/lib/close-sheet';

/**
 * "Zgłoś …" (#27, #220, DSA): a reason and optional details for a photo, an
 * entry, a member's name or a group (`ReportTarget`), sent to the admins; the
 * reported person isn't told. Opened from the receipt viewer, entry detail,
 * the member sheet, a member's avatar and Group info.
 */
export default function ReportSheet() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const target = reportTargetFromParams(useLocalSearchParams());
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const report = useReport();
  const titles: Record<ReportTarget['kind'], string> = {
    photo: t`Zgłoś zdjęcie`,
    entry: t`Zgłoś wpis`,
    member: t`Zgłoś członka`,
    group: t`Zgłoś grupę`,
  };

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
        <Text style={styles.text}>{t`Administrator sprawdzi zgłoszenie i w razie potrzeby usunie tę treść.`}</Text>
        <Button label={t`Zamknij`} onPress={closeSheet} />
      </View>
    );
  }

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{target ? titles[target.kind] : t`Zgłoś`}</Text>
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
        onPress={() => reason && target && report.mutate({ target, reason, details })}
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
