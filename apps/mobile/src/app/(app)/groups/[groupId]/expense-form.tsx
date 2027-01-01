import { useLingui } from '@lingui/react/macro';
import { availableGroupActions, Category, defaultEntryDate, LocalDate, minorUnitDigits } from '@split-pay/shared';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { DateField } from '@/components/date-field';
import { FormScrollView } from '@/components/form-scroll-view';
import { Icon } from '@/components/icon';
import { TextInput } from '@/components/text-input';
import { Button } from '@/components/button';
import { GroupNotFound } from '@/components/group-not-found';
import { cleanAmountInput, parseAmountInput } from '@/features/entries/amount-input';
import { composerStore } from '@/features/entries/composer-store';
import { myMemberId } from '@/features/entries/conversation';
import { CategoryIcon } from '@/features/entries/category-icon-view';
import { CurrencyPicker } from '@/features/entries/currency-picker';
import { knownEntriesQuery, useCreateEntry, useEditEntry } from '@/features/entries/entries-query';
import {
  editedEntry,
  expenseFormFromEntry,
  type FormEntry,
  isEditableInForm,
  versionConflictEntry,
} from '@/features/entries/entry-edit';
import {
  type ExpenseForm,
  type ExpenseFormField,
  entryCurrencies,
  type ExpenseFormKind,
  expenseFormFromComposer,
  formBaseAmount,
  parseExpenseForm,
  todayLocalDate,
  withCurrency,
  withDate,
  withRate,
  withSuggestedRate,
  withTitle,
} from '@/features/entries/expense-draft';
import { detailsStartExpanded, expenseDetailsSummary } from '@/features/entries/expense-details';
import { PayersField, SplitField } from '@/features/entries/split-fields';
import { useEntryLabels } from '@/features/entries/use-entry-labels';
import { type GroupDetail, useGroup } from '@/features/groups/groups-query';
import { ratesQuery } from '@/features/rates/rates-query';
import { LockedOfflineError, OutboxBlockedError } from '@/features/offline/offline-changes';
import { pendingReceipt } from '@/features/photos/pending-receipt';
import {
  type PhotoProblem,
  photoProblem,
  type ReceiptDraft,
  receiptDraftFromEntry,
  receiptPhotoIdToSave,
  withUploadedReceipt,
} from '@/features/photos/photo-draft';
import { receiptsQuery, uploadReceipt } from '@/features/photos/photos-query';
import { ReceiptField } from '@/features/photos/receipt-field';
import { type ReceiptSplit, receiptSplitFromForm, withReceiptSplit } from '@/features/receipt-split/receipt-split';
import { receiptSplitSession } from '@/features/receipt-split/receipt-split-session';
import { useFormatters } from '@/i18n/use-formatters';
import { authClient } from '@/lib/auth-client';
import { closeSheet } from '@/lib/close-sheet';

/**
 * The full expense form ("+" in the composer), prefilled from the composer's
 * draft. Saving creates the expense and clears the composer; dismissing
 * leaves the composer's values where they were.
 * Expense or income (#13; the payers field picks the recipients), payer(s),
 * date, category, split modes with a live preview of every member's share
 * (#12), currency with the frozen rate (#14, prefilled with the ECB rate for
 * the date, editable) and the receipt photo (#26; 📷 in the composer opens
 * the form with the photo it just took, see `pendingReceipt`).
 * Secondary fields stay out of the way (#149): the currency is picked from the
 * amount's currency suffix, the rate shows only for a foreign currency, and
 * category, date and receipt sit in a collapsed "Więcej szczegółów" section
 * with a one-line summary. From the receipt, "Rozpisz kwoty na zdjęciu" opens the
 * amounts on the photo (ADR-0036), which come back as the amount and the split.
 * With `?entryId=` it is the edit screen (#11, long-press "Edytuj" or "Edytuj"
 * in the entry detail): prefilled from the cached entry, saved with the
 * version it was based on; a version conflict closes it and marks the bubble.
 */
export default function ExpenseFormSheet() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const { groupId, entryId } = useLocalSearchParams<{ groupId: string; entryId?: string }>();
  const group = useGroup(groupId);
  const entries = useQuery({ ...knownEntriesQuery(groupId), enabled: entryId !== undefined });
  if (group.isPending || (entryId !== undefined && entries.isPending)) {
    return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  }
  if (group.isError) return <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />;
  if (entryId === undefined) return <ExpenseFormView group={group.data} />;
  const entry = entries.data?.find((e) => e.id === entryId);
  if (!entry || !isEditableInForm(entry)) {
    return (
      <View style={styles.content}>
        <Text style={styles.value}>{t`Tego wpisu już nie ma.`}</Text>
        <Button variant="tertiary" label={t`Zamknij`} onPress={closeSheet} />
      </View>
    );
  }
  return <ExpenseFormView group={group.data} editing={entry} />;
}

function ExpenseFormView({ group, editing }: { group: GroupDetail; editing?: FormEntry }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const labels = useEntryLabels();
  const session = authClient.useSession();
  const me = myMemberId(group, session.data?.user.id);
  // A local group (ADR-0021) has no foreign currencies (no rates) and no receipt photos.
  const actions = availableGroupActions(group);
  // One id per form: a retry after a lost response can't add the expense twice.
  const [id] = useState(() => randomUUID());
  const [form, setForm] = useState<ExpenseForm>(() =>
    editing ? expenseFormFromEntry(editing) : expenseFormFromComposer({
      draft: composerStore.get(group.id),
      group,
      members: group.members,
      myMemberId: me,
      today: todayLocalDate(),
    }),
  );
  const [errors, setErrors] = useState<ExpenseFormField[]>([]);
  // The receipt is uploaded on save, before the entry that points at it.
  const [receipt, setReceipt] = useState<ReceiptDraft>(() => {
    if (editing) return receiptDraftFromEntry(editing);
    const taken = pendingReceipt.get(group.id);
    return taken ? { kind: 'local', photo: taken } : { kind: 'none' };
  });
  // The amounts on the receipt photo, kept while the form is open so that they can be corrected.
  const [receiptSplit, setReceiptSplit] = useState<ReceiptSplit>();
  const [uploading, setUploading] = useState(false);
  const [receiptProblem, setReceiptProblem] = useState<PhotoProblem | null>(null);
  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(() => detailsStartExpanded({ form, receipt, editing, group }));
  const storedReceipts = useQuery({ ...receiptsQuery(group.id), enabled: receipt.kind === 'stored' });
  const createEntry = useCreateEntry(group.id);
  const editEntry = useEditEntry(group.id);
  const [deletedMeanwhile, setDeletedMeanwhile] = useState(false);
  const saving = editing ? editEntry : createEntry;
  const format = useFormatters();
  const digits = minorUnitDigits(form.currency);
  const foreign = form.currency !== group.baseCurrency;

  // The ECB rate for the date (or the device's last cached one offline), prefilled until the user types a rate.
  const rateDate = form.date.trim();
  const rates = useQuery({
    ...ratesQuery(group.baseCurrency, rateDate),
    enabled: foreign && LocalDate.safeParse(rateDate).success,
  });
  const suggestedRate = foreign ? rates.data?.table?.rates[form.currency] : undefined;
  useEffect(() => {
    if (suggestedRate) setForm((current) => withSuggestedRate(current, suggestedRate));
  }, [suggestedRate]);
  const baseAmount = formBaseAmount(form, group.baseCurrency);

  const update = (next: ExpenseForm, fields: ExpenseFormField[]) => {
    setForm(next);
    setErrors((current) => current.filter((f) => !fields.includes(f)));
  };

  const amount = parseAmountInput(form.amount, digits);
  const income = form.kind === 'income';
  const kinds: { kind: ExpenseFormKind; label: string }[] = [
    { kind: 'expense', label: t`Wydatek` },
    { kind: 'income', label: t`↓ Wpływ` },
  ];

  const openReceiptSplit = (photoUri: string) => {
    receiptSplitSession.open({
      groupId: group.id,
      entryId: editing?.id ?? id,
      receipt,
      photoUri,
      split: receiptSplitFromForm(form, group.members, receiptSplit),
      members: group.members,
      myMemberId: me,
      payerMemberId: form.payers.multiple || form.payerMemberId === '' ? null : form.payerMemberId,
      onUploaded: (photoId) => setReceipt((current) => withUploadedReceipt(current, photoId)),
      onDone: (split) => {
        setReceiptSplit(split);
        setForm((current) => withReceiptSplit(current, split, group.baseCurrency));
        setErrors((current) => current.filter((f) => !['amount', 'rate', 'split'].includes(f)));
      },
    });
    router.push({ pathname: '/groups/[groupId]/receipt-split', params: { groupId: group.id } });
  };

  /**
   * The receipt's photo id, uploading a new photo first; `undefined` when the upload failed.
   * The upload needs the network: offline, the entry is not queued (#22's outbox
   * carries no photos) and the form keeps the photo with the upload error.
   */
  const savedReceiptId = async (entryId: string): Promise<string | null | undefined> => {
    const ready = receiptPhotoIdToSave(receipt);
    if (ready !== undefined || receipt.kind !== 'local') return ready;
    if (!onlineManager.isOnline()) {
      setReceiptProblem('upload_failed');
      setDetailsOpen(true);
      return undefined;
    }
    setUploading(true);
    setReceiptProblem(null);
    try {
      const photoId = await uploadReceipt(group.id, entryId, receipt.photo);
      // A retried save reuses this upload.
      setReceipt(withUploadedReceipt(receipt, photoId));
      return photoId;
    } catch (error) {
      setReceiptProblem(photoProblem(error));
      setDetailsOpen(true);
      return undefined;
    } finally {
      setUploading(false);
    }
  };

  const showErrors = (fields: ExpenseFormField[]) => {
    setErrors(fields);
    // The date lives in "Więcej szczegółów": open it so its error is visible.
    if (fields.includes('date')) setDetailsOpen(true);
  };

  const submit = async () => {
    if (editing) {
      const parsed = editedEntry(editing, form, { group, members: group.members });
      if (!parsed.ok) {
        showErrors(parsed.errors);
        return;
      }
      const receiptPhotoId = await savedReceiptId(editing.id);
      if (receiptPhotoId === undefined) return;
      editEntry.mutate(
        { base: editing, input: { ...parsed.value, receiptPhotoId } },
        {
          onSuccess: closeSheet,
          onError: (error) => {
            const current = versionConflictEntry(error);
            // Changed by someone else: the bubble shows "!" (useEditEntry marked it).
            if (current && current.deletedAt === null) closeSheet();
            else if (current) setDeletedMeanwhile(true);
          },
        },
      );
      return;
    }
    const parsed = parseExpenseForm(form, { id, group, members: group.members });
    if (!parsed.ok) {
      showErrors(parsed.errors);
      return;
    }
    const receiptPhotoId = await savedReceiptId(id);
    if (receiptPhotoId === undefined) return;
    createEntry.mutate({ ...parsed.value, receiptPhotoId }, {
      onSuccess: () => {
        composerStore.clear(group.id);
        pendingReceipt.clear(group.id);
        closeSheet();
      },
    });
  };

  const fieldError: Record<ExpenseFormField, string> = {
    amount: t`Podaj kwotę większą od zera.`,
    title: t`Podaj tytuł.`,
    payer: income ? t`Wybierz, kto otrzymuje pieniądze.` : t`Wybierz, kto zapłacił.`,
    date: t`Wybierz datę.`,
    rate: t`Podaj kurs większy od zera, np. 4,3215.`,
    // The split and payer sections show what doesn't add up themselves.
    payerAmounts: '',
    split: '',
  };
  const rateSource = !foreign
    ? null
    : rates.isPending && rates.fetchStatus !== 'idle'
      ? t`Pobieram kurs EBC…`
      : rates.data?.table && suggestedRate
        ? rates.data.from === 'device'
          ? t`Offline: ostatni zapisany kurs EBC z ${format.date(rates.data.table.ratesDate)}.`
          : t`Kurs EBC z ${format.date(rates.data.table.ratesDate)}.`
        : t`Brak kursu EBC dla tej daty — wpisz go ręcznie.`;
  const pickedDate = LocalDate.safeParse(form.date.trim()).success ? form.date.trim() : null;
  const details = expenseDetailsSummary(form, receipt, todayLocalDate());
  const detailsSummary = [
    details.date.kind === 'today'
      ? t`Dzisiaj`
      : details.date.kind === 'date'
        ? format.date(details.date.date)
        : details.date.text === ''
          ? t`Bez daty`
          : details.date.text,
    details.category === null ? t`Bez kategorii` : labels.category[details.category],
    ...(actions.receiptPhotos ? [details.receipt ? t`Z paragonem` : t`Bez paragonu`] : []),
  ].join(' · ');
  const errorFor = (field: ExpenseFormField) =>
    errors.includes(field) && fieldError[field] !== '' ? <Text style={styles.error}>{fieldError[field]}</Text> : null;

  return (
    <FormScrollView
      // Store screenshot mode (store/README.md): `?scroll=`; stripped from builds without the flag.
      {...(process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1'
        ? require('@/features/screenshots/screenshot-link').screenshotFormScrollProps
        : null)}
      style={styles.flex}
      contentContainerStyle={styles.content}>
      <Text style={styles.heading}>
        {editing ? (income ? t`Edytuj wpływ` : t`Edytuj wydatek`) : income ? t`Nowy wpływ` : t`Nowy wydatek`}
      </Text>

      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t`Rodzaj wpisu`}>
        {kinds.map(({ kind, label }) => {
          const selected = (form.kind ?? 'expense') === kind;
          return (
            <Pressable
              key={kind}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => update({ ...form, kind }, [])}
              style={[styles.chip, selected && (kind === 'income' ? styles.chipIncome : styles.chipSelected)]}>
              <Text style={styles.chipLabel}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>{t`Kwota`}</Text>
        <View style={[styles.amountRow, errors.includes('amount') && styles.inputInvalid]}>
          <TextInput
            value={form.amount}
            onChangeText={(text) => update({ ...form, amount: cleanAmountInput(text, digits) }, ['amount'])}
            placeholder="0"
            accessibilityLabel={t`Kwota`}
            placeholderTextColor={theme.colors.textMuted}
            keyboardType="decimal-pad"
            style={styles.amountInput}
          />
          {actions.foreignCurrencies ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t`Waluta: ${form.currency}. Zmień walutę`}
              hitSlop={8}
              onPress={() => setCurrencyPickerOpen(true)}
              style={({ pressed }) => [styles.currencyButton, pressed && styles.pressed]}>
              <Text style={styles.currencyPickable}>{form.currency}</Text>
              <Icon name="ChevronDown" size={theme.font.sizeMd} color={theme.colors.primary} />
            </Pressable>
          ) : (
            <Text style={styles.currency}>{form.currency}</Text>
          )}
        </View>
        {baseAmount !== null ? <Text style={styles.value}>≈ {format.amount(baseAmount, group.baseCurrency)}</Text> : null}
        {errorFor('amount')}
      </View>

      {foreign ? (
        <View style={styles.field}>
          <Text style={styles.label}>{t`Kurs: 1 ${form.currency} = ? ${group.baseCurrency}`}</Text>
          <TextInput
            value={form.rate}
            onChangeText={(rate) => update(withRate(form, rate), ['rate'])}
            placeholder="4,3215"
            accessibilityLabel={t`Kurs: 1 ${form.currency} = ? ${group.baseCurrency}`}
            placeholderTextColor={theme.colors.textMuted}
            keyboardType="decimal-pad"
            maxLength={20}
            style={[styles.input, errors.includes('rate') && styles.inputInvalid]}
          />
          {rateSource ? <Text style={styles.label}>{rateSource}</Text> : null}
          {errorFor('rate')}
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={styles.label}>{t`Tytuł`}</Text>
        <TextInput
          value={form.title}
          onChangeText={(title) => update(withTitle(form, title), ['title'])}
          placeholder={t`Za co?`}
          accessibilityLabel={t`Tytuł`}
          placeholderTextColor={theme.colors.textMuted}
          maxLength={120}
          style={[styles.input, errors.includes('title') && styles.inputInvalid]}
        />
        {errorFor('title')}
      </View>

      <PayersField
        members={group.members}
        myMemberId={me}
        payerMemberId={form.payerMemberId}
        payers={form.payers}
        amountText={form.amount}
        amount={amount}
        digits={digits}
        currency={form.currency}
        showErrors={errors.includes('payerAmounts')}
        onChangePayer={(payerMemberId) => update({ ...form, payerMemberId }, ['payer'])}
        onChangePayers={(payers) => update({ ...form, payers }, ['payer', 'payerAmounts'])}
        income={income}
      />
      {errorFor('payer')}

      <SplitField
        members={group.members}
        myMemberId={me}
        split={form.split}
        participantIds={form.participantIds}
        amount={amount}
        digits={digits}
        currency={form.currency}
        showErrors={errors.includes('split')}
        onChange={(split) => update({ ...form, split }, ['split'])}
        onChangeParticipants={(participantIds) => update({ ...form, participantIds }, ['split'])}
      />

      <View style={styles.details}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: detailsOpen }}
          accessibilityLabel={t`Więcej szczegółów: ${detailsSummary}`}
          onPress={() => setDetailsOpen((open) => !open)}
          style={({ pressed }) => [styles.detailsHeader, pressed && styles.pressed]}>
          <View style={styles.detailsHeading}>
            <Text style={styles.detailsTitle}>{t`Więcej szczegółów`}</Text>
            {detailsOpen ? null : (
              <Text style={styles.label} numberOfLines={1}>
                {detailsSummary}
              </Text>
            )}
          </View>
          <Icon name={detailsOpen ? 'ChevronDown' : 'ChevronRight'} size={theme.font.sizeMd} color={theme.colors.textMuted} />
        </Pressable>
        {detailsOpen ? (
          <>
            <View style={styles.field}>
              <Text style={styles.label}>{t`Kategoria`}</Text>
              <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t`Kategoria`}>
                {Category.options.map((category) => (
                  <Pressable
                    key={category}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: form.category === category }}
                    onPress={() => update({ ...form, category, categoryChosen: true }, [])}
                    style={[styles.chip, styles.categoryChip, form.category === category && styles.chipSelected]}>
                    <CategoryIcon category={category} size={theme.font.sizeSm} />
                    <Text style={styles.chipLabel}>{labels.category[category]}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <DateField
                label={t`Data`}
                value={pickedDate}
                opensOn={defaultEntryDate(todayLocalDate(), group)}
                invalid={errors.includes('date')}
                onChange={(date) => update(withDate(form, date, group.members), ['date', 'split'])}
              />
              {errorFor('date')}
            </View>

            {actions.receiptPhotos ? (
              <ReceiptField
                draft={receipt}
                storedUrl={receipt.kind === 'stored' ? storedReceipts.data?.get(editing?.id ?? '')?.url : undefined}
                problem={receiptProblem}
                onChange={(next) => {
                  setReceipt(next);
                  setReceiptSplit(undefined);
                  setReceiptProblem(null);
                }}
                onSplitAmounts={income ? undefined : openReceiptSplit}
              />
            ) : null}
          </>
        ) : null}
      </View>

      {deletedMeanwhile ? (
        <Text style={styles.error}>{t`Ten wpis został w międzyczasie usunięty. Twoje zmiany nie zostały zapisane.`}</Text>
      ) : saving.error instanceof OutboxBlockedError ? (
        <Text style={styles.error}>{t`Najpierw rozwiąż konflikt tego wpisu (czerwony „!”).`}</Text>
      ) : saving.error instanceof LockedOfflineError ? (
        <Text style={styles.error}>{t`Bez internetu możesz edytować tylko wpisy dodane przez siebie.`}</Text>
      ) : saving.isError && !versionConflictEntry(saving.error) ? (
        <Text style={styles.error}>
          {editing
            ? t`Nie udało się zapisać zmian. Spróbuj ponownie.`
            : income
              ? t`Nie udało się dodać wpływu. Spróbuj ponownie.`
              : t`Nie udało się dodać wydatku. Spróbuj ponownie.`}
        </Text>
      ) : null}

      <Button
        label={t`Zapisz`}
        onPress={() => void submit()}
        loading={saving.isPending || uploading}
        disabled={deletedMeanwhile}
      />
      <Button variant="tertiary" label={t`Anuluj`} onPress={closeSheet} />

      {actions.foreignCurrencies ? (
        <CurrencyPicker
          visible={currencyPickerOpen}
          currencies={entryCurrencies(group.baseCurrency)}
          selected={form.currency}
          onSelect={(currency) => update(withCurrency(form, currency, group.baseCurrency), ['amount', 'rate'])}
          onClose={() => setCurrencyPickerOpen(false)}
        />
      ) : null}
    </FormScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  flex: {
    flex: 1,
  },
  loading: {
    padding: theme.space(6),
  },
  content: {
    gap: theme.space(4),
    padding: theme.space(4),
    paddingTop: theme.space(6),
    paddingBottom: theme.space(10),
    backgroundColor: theme.colors.background,
  },
  heading: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  field: {
    gap: theme.space(2),
  },
  label: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  value: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    minHeight: 48,
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  amountInput: {
    flex: 1,
    paddingVertical: theme.space(2),
    color: theme.colors.text,
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
  },
  currency: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.textMuted,
  },
  currencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1),
    minHeight: 44,
    paddingStart: theme.space(2),
  },
  currencyPickable: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
  details: {
    gap: theme.space(4),
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    minHeight: 48,
  },
  detailsHeading: {
    flex: 1,
    gap: theme.space(1),
  },
  detailsTitle: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  inputInvalid: {
    borderColor: theme.colors.negative,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space(2),
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.pill,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1),
  },
  chipSelected: {
    borderColor: theme.colors.primary,
  },
  chipIncome: {
    borderColor: theme.colors.positive,
  },
  chipLabel: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
  },
}));
