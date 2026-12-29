import { useLingui } from '@lingui/react/macro';
import type { LocalDate, NewAppNotice } from '@split-pay/shared';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { DateField } from '@/components/date-field';
import { localDateOf } from '@/components/date-field-value';
import { SettingSwitch } from '@/components/setting-switch';
import { TextInput, type TextInputProps } from '@/components/text-input';
import {
  endOfDay,
  firstDay,
  lastDay,
  type NoticeCopyForm,
  type NoticeForm,
  type NoticeFormField,
  parseNoticeForm,
  startOfDay,
} from './notice-form';

/** The form of one in-app notice (#240). Fields to correct are marked after the first attempt to save. */
export function NoticeEditor({
  initial,
  saving,
  failed,
  onSave,
  onCancel,
}: {
  initial: NoticeForm;
  saving: boolean;
  failed: boolean;
  onSave: (notice: NewAppNotice) => void;
  onCancel: () => void;
}) {
  const { t } = useLingui();
  const [form, setForm] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const set = (fields: Partial<NoticeForm>) => setForm((current) => ({ ...current, ...fields }));
  const parsed = parseNoticeForm(form);
  const wrong = (field: NoticeFormField) => attempted && parsed.errors !== null && parsed.errors.has(field);
  const submit = () => {
    setAttempted(true);
    if (parsed.notice) onSave(parsed.notice);
  };

  return (
    <View style={styles.form}>
      <Field
        label={t`Do wersji (włącznie)`}
        value={form.maxVersion}
        onChangeText={(maxVersion) => set({ maxVersion })}
        placeholder="1.0.0"
        autoCapitalize="none"
        error={wrong('maxVersion') ? t`Podaj wersję w postaci 1.0.0.` : null}
      />
      <Field
        label={t`Od wersji (opcjonalnie)`}
        value={form.minVersion}
        onChangeText={(minVersion) => set({ minVersion })}
        placeholder="1.0.0"
        autoCapitalize="none"
        error={wrong('minVersion') ? t`Podaj wersję w postaci 1.0.0, nie wyższą niż „Do wersji”.` : null}
      />
      <SettingSwitch label="iOS" value={form.ios} onValueChange={(ios) => set({ ios })} />
      <SettingSwitch label="Android" value={form.android} onValueChange={(android) => set({ android })} />
      {wrong('platforms') ? <Text style={styles.error}>{t`Wybierz co najmniej jedną platformę.`}</Text> : null}

      <OptionalDay
        label={t`Pokazuj od dnia`}
        clearLabel={t`Pokazuj od razu`}
        day={form.startsAt && firstDay(form.startsAt)}
        onChange={(day) => set({ startsAt: day && startOfDay(day) })}
      />
      <OptionalDay
        label={t`Pokazuj do dnia (włącznie)`}
        clearLabel={t`Pokazuj bezterminowo`}
        day={form.endsAt && lastDay(form.endsAt)}
        onChange={(day) => set({ endsAt: day && endOfDay(day) })}
      />
      {wrong('dates') ? <Text style={styles.error}>{t`Koniec musi być po początku.`}</Text> : null}

      <SettingSwitch
        label={t`Pokaż w okienku`}
        hint={t`Okienko pojawia się raz. Bez tego powiadomienie jest paskiem nad listą grup.`}
        value={form.modal}
        onValueChange={(modal) => set({ modal })}
      />
      {form.modal ? null : (
        <SettingSwitch
          label={t`Można zamknąć`}
          value={form.dismissible}
          onValueChange={(dismissible) => set({ dismissible })}
        />
      )}
      <SettingSwitch label={t`Przycisk`} value={form.hasButton} onValueChange={(hasButton) => set({ hasButton })} />
      {form.hasButton ? (
        <Field
          label={t`Adres strony (pusty: sklep z aplikacją)`}
          value={form.url}
          onChangeText={(url) => set({ url })}
          placeholder="https://"
          autoCapitalize="none"
          inputMode="url"
          error={wrong('url') ? t`Podaj pełny adres zaczynający się od https://.` : null}
        />
      ) : null}

      <CopyFields
        language={t`Po angielsku`}
        copy={form.en}
        hasButton={form.hasButton}
        onChange={(en) => set({ en })}
        error={wrong('en') ? t`Podaj tytuł i treść po angielsku.` : null}
      />
      <CopyFields
        language={t`Po polsku (opcjonalnie)`}
        copy={form.pl}
        hasButton={form.hasButton}
        onChange={(pl) => set({ pl })}
        error={wrong('pl') ? t`Podaj tytuł i treść po polsku albo zostaw wszystkie pola puste.` : null}
      />

      {attempted && parsed.errors ? <Text style={styles.error}>{t`Popraw zaznaczone pola.`}</Text> : null}
      {failed ? <Text style={styles.error}>{t`Nie udało się zapisać powiadomienia. Spróbuj ponownie.`}</Text> : null}
      <Button label={t`Zapisz`} loading={saving} onPress={submit} />
      <Button variant="tertiary" label={t`Anuluj`} disabled={saving} onPress={onCancel} />
    </View>
  );
}

function Field({ label, error, ...input }: { label: string; error: string | null } & TextInputProps) {
  const { theme } = useUnistyles();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error ? styles.wrongInput : null]}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={label}
        autoCorrect={false}
        {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function OptionalDay({
  label,
  clearLabel,
  day,
  onChange,
}: {
  label: string;
  clearLabel: string;
  day: LocalDate | null;
  onChange: (day: LocalDate | null) => void;
}) {
  return (
    <View style={styles.field}>
      <DateField label={label} value={day} onChange={onChange} opensOn={localDateOf(new Date())} />
      {day ? <Button variant="tertiary" label={clearLabel} onPress={() => onChange(null)} /> : null}
    </View>
  );
}

function CopyFields({
  language,
  copy,
  hasButton,
  onChange,
  error,
}: {
  language: string;
  copy: NoticeCopyForm;
  hasButton: boolean;
  onChange: (copy: NoticeCopyForm) => void;
  error: string | null;
}) {
  const { t } = useLingui();
  return (
    <View style={styles.field}>
      <Text style={styles.language}>{language}</Text>
      <Field label={t`Tytuł`} value={copy.title} onChangeText={(title) => onChange({ ...copy, title })} error={null} />
      <Field label={t`Treść`} value={copy.body} onChangeText={(body) => onChange({ ...copy, body })} multiline error={null} />
      {hasButton ? (
        <Field
          label={t`Napis na przycisku (opcjonalnie)`}
          value={copy.actionLabel}
          onChangeText={(actionLabel) => onChange({ ...copy, actionLabel })}
          error={null}
        />
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  form: {
    gap: theme.space(3),
  },
  field: {
    gap: theme.space(1),
  },
  label: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  language: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
  },
  wrongInput: {
    borderColor: theme.colors.negative,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
