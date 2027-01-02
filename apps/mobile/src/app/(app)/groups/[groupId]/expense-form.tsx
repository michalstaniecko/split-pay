import { useLingui } from '@lingui/react/macro';
import { availableGroupActions, defaultEntryDate, LocalDate, minorUnitDigits } from '@split-pay/shared';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { DatePanel } from '@/components/date-panel';
import { FormPanel } from '@/components/form-panel';
import { FormScrollView } from '@/components/form-scroll-view';
import { FormSheetHeader } from '@/components/form-sheet-header';
import { GroupNotFound } from '@/components/group-not-found';
import { ListGroup } from '@/components/list-group';
import { ListRow } from '@/components/list-row';
import { cleanAmountInput, parseAmountInput } from '@/features/entries/amount-input';
import { composerStore } from '@/features/entries/composer-store';
import { myMemberId } from '@/features/entries/conversation';
import { CategoryIcon } from '@/features/entries/category-icon-view';
import { CategoryPicker } from '@/features/entries/category-picker';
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
import { EntryKindRow } from '@/features/entries/entry-kind-row';
import { ExpenseAmountCard } from '@/features/entries/expense-amount-card';
import { expenseDetailsSummary } from '@/features/entries/expense-details';
import { PayersRow, SplitRow } from '@/features/entries/expense-rows';
import { PayersPicker, SplitPicker } from '@/features/entries/split-pickers';
import { useEntryLabels } from '@/features/entries/use-entry-labels';
import { type GroupDetail, useGroup } from '@/features/groups/groups-query';
import { ratesQuery } from '@/features/rates/rates-query';
import { LockedOfflineError, OutboxBlockedError } from '@/features/offline/offline-changes';
import { pendingReceipt } from '@/features/photos/pending-receipt';
import {
  noReceipt,
  type PhotoProblem,
  photoProblem,
  type ReceiptDraft,
  receiptDraftFromEntry,
  receiptPhotoIdToSave,
  receiptPreviewUri,
  withUploadedReceipt,
} from '@/features/photos/photo-draft';
import { receiptsQuery, uploadReceipt } from '@/features/photos/photos-query';
import { ReceiptActions, ReceiptThumbnail, useReceiptPhoto } from '@/features/photos/receipt-field';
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
 * The form fits one screen: the amount, its currency and the title are typed in
 * place, everything else is a row that shows its value, like in Settings, and
 * opens a panel over the form. Save and Cancel stay in the header. A row also
 * says what doesn't add up, and saving opens the panel to fix it in. From the
 * receipt, "Rozpisz kwoty na zdjęciu" opens the amounts on the photo
 * (ADR-0036), which come back as the amount and the split.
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
      <View style={styles.missing}>
        <Text style={styles.value}>{t`Tego wpisu już nie ma.`}</Text>
        <Button variant="tertiary" label={t`Zamknij`} onPress={closeSheet} />
      </View>
    );
  }
  return <ExpenseFormView group={group.data} editing={entry} />;
}

type FormPanelName = 'payers' | 'split' | 'category' | 'date' | 'receipt';

/** Where a field that could not be saved is corrected, when it isn't typed in the form itself. */
const PANEL_OF_FIELD: Partial<Record<ExpenseFormField, FormPanelName>> = {
  payer: 'payers',
  payerAmounts: 'payers',
  split: 'split',
  date: 'date',
};

function ExpenseFormView({ group, editing }: { group: GroupDetail; editing?: FormEntry }) {
  const { t } = useLingui();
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
  const [panel, setPanel] = useState<FormPanelName | null>(null);
  const showPanel = (name: FormPanelName) => {
    Keyboard.dismiss();
    setPanel(name);
  };
  const closePanel = () => setPanel(null);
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
  const openReceiptSplit = (photoUri: string) => {
    closePanel();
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
      return undefined;
    } finally {
      setUploading(false);
    }
  };

  const showErrors = (fields: ExpenseFormField[]) => {
    setErrors(fields);
    const panels = fields.map((field) => PANEL_OF_FIELD[field]);
    if (panels[0] && !panels.includes(undefined)) showPanel(panels[0]);
  };

  const changeReceipt = (next: ReceiptDraft) => {
    setReceipt(next);
    setReceiptSplit(undefined);
    setReceiptProblem(null);
  };
  const receiptPhoto = useReceiptPhoto({ problem: receiptProblem, onChange: changeReceipt });
  const storedReceiptUrl = receipt.kind === 'stored' ? storedReceipts.data?.get(editing?.id ?? '')?.url : undefined;
  const receiptUri = receiptPreviewUri(receipt, storedReceiptUrl);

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
  const rateSource =
    rates.isPending && rates.fetchStatus !== 'idle'
      ? t`Pobieram kurs EBC…`
      : rates.data?.table && suggestedRate
        ? rates.data.from === 'device'
          ? t`Offline: ostatni zapisany kurs EBC z ${format.date(rates.data.table.ratesDate)}.`
          : t`Kurs EBC z ${format.date(rates.data.table.ratesDate)}.`
        : t`Brak kursu EBC dla tej daty — wpisz go ręcznie.`;
  const pickedDate = LocalDate.safeParse(form.date.trim()).success ? form.date.trim() : null;
  const details = expenseDetailsSummary(form, todayLocalDate());
  const dateText =
    details.date.kind === 'today'
      ? t`Dzisiaj`
      : details.date.kind === 'date'
        ? format.date(details.date.date)
        : details.date.text || t`Bez daty`;
  const errorFor = (field: ExpenseFormField) => (errors.includes(field) && fieldError[field]) || null;
  const saveError = deletedMeanwhile
    ? t`Ten wpis został w międzyczasie usunięty. Twoje zmiany nie zostały zapisane.`
    : saving.error instanceof OutboxBlockedError
      ? t`Najpierw rozwiąż konflikt tego wpisu (czerwony „!”).`
      : saving.error instanceof LockedOfflineError
        ? t`Bez internetu możesz edytować tylko wpisy dodane przez siebie.`
        : saving.isError && !versionConflictEntry(saving.error)
          ? editing
            ? t`Nie udało się zapisać zmian. Spróbuj ponownie.`
            : income
              ? t`Nie udało się dodać wpływu. Spróbuj ponownie.`
              : t`Nie udało się dodać wydatku. Spróbuj ponownie.`
          : null;
  const amountContext = { members: group.members, myMemberId: me, amount, digits, currency: form.currency };

  const openPanel = () => {
    switch (panel) {
      case null:
        return null;
      case 'payers':
        return (
          <FormPanel
            title={income ? t`Kto otrzymuje` : t`Kto zapłacił`}
            closeLabel={form.payers.multiple ? t`Gotowe` : undefined}
            onClose={closePanel}>
            <PayersPicker
              {...amountContext}
              payerMemberId={form.payerMemberId}
              payers={form.payers}
              amountText={form.amount}
              showErrors={errors.includes('payerAmounts')}
              onPickPayer={(payerMemberId) => {
                update({ ...form, payerMemberId }, ['payer']);
                closePanel();
              }}
              onChangePayers={(payers) => update({ ...form, payers }, ['payer', 'payerAmounts'])}
              income={income}
            />
          </FormPanel>
        );
      case 'split':
        return (
          <FormPanel title={t`Podział`} closeLabel={t`Gotowe`} onClose={closePanel}>
            <SplitPicker
              {...amountContext}
              split={form.split}
              participantIds={form.participantIds}
              showErrors={errors.includes('split')}
              onChange={(split) => update({ ...form, split }, ['split'])}
              onChangeParticipants={(participantIds) => update({ ...form, participantIds }, ['split'])}
            />
          </FormPanel>
        );
      case 'category':
        return (
          <FormPanel title={t`Kategoria`} onClose={closePanel}>
            <CategoryPicker
              selected={details.category}
              onPick={(category) => {
                update({ ...form, category, categoryChosen: true }, []);
                closePanel();
              }}
            />
          </FormPanel>
        );
      case 'date':
        return (
          <DatePanel
            title={t`Data`}
            value={pickedDate ?? defaultEntryDate(todayLocalDate(), group)}
            onChange={(date) => update(withDate(form, date, group.members), ['date', 'split'])}
            onClose={closePanel}
          />
        );
      case 'receipt':
        return (
          <FormPanel title={t`Paragon`} onClose={closePanel}>
            <ReceiptActions
              previewUri={receiptUri}
              error={receiptPhoto.error}
              onChoose={() => void receiptPhoto.choose()}
              onRemove={() => {
                changeReceipt(noReceipt);
                closePanel();
              }}
              onSplitAmounts={income ? undefined : openReceiptSplit}
            />
          </FormPanel>
        );
    }
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.form} importantForAccessibility={panel === null ? 'auto' : 'no-hide-descendants'}>
        <FormScrollView
          // Store screenshot mode (store/README.md): `?scroll=`; stripped from builds without the flag.
          {...(process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1'
            ? require('@/features/screenshots/screenshot-link').screenshotFormScrollProps
            : null)}
          stickyHeaderIndices={[0]}
          style={styles.form}>
          <FormSheetHeader
            title={editing ? (income ? t`Edytuj wpływ` : t`Edytuj wydatek`) : income ? t`Nowy wpływ` : t`Nowy wydatek`}
            onCancel={closeSheet}
            onSave={() => void submit()}
            saving={saving.isPending || uploading}
            saveDisabled={deletedMeanwhile}
          />
          <View style={styles.content}>
            {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
            <ExpenseAmountCard
              amount={form.amount}
              currency={form.currency}
              title={form.title}
              rate={
                foreign
                  ? {
                      baseCurrency: group.baseCurrency,
                      value: form.rate,
                      source: rateSource,
                      converted: baseAmount === null ? null : format.amount(baseAmount, group.baseCurrency),
                      error: errorFor('rate'),
                      onChange: (rate) => update(withRate(form, rate), ['rate']),
                    }
                  : null
              }
              amountError={errorFor('amount')}
              titleError={errorFor('title')}
              onChangeAmount={(text) => update({ ...form, amount: cleanAmountInput(text, digits) }, ['amount'])}
              onChangeTitle={(title) => update(withTitle(form, title), ['title'])}
              onPressCurrency={actions.foreignCurrencies ? () => setCurrencyPickerOpen(true) : undefined}
            />
            <ListGroup>
              <PayersRow
                {...amountContext}
                payerMemberId={form.payerMemberId}
                payers={form.payers}
                income={income}
                error={errorFor('payer')}
                onPress={() => showPanel('payers')}
              />
              <SplitRow
                {...amountContext}
                split={form.split}
                participantIds={form.participantIds}
                onPress={() => showPanel('split')}
              />
            </ListGroup>
            <ListGroup>
              <ListRow
                kind="link"
                label={t`Kategoria`}
                trailing={details.category ? <CategoryIcon category={details.category} /> : undefined}
                value={details.category ? labels.category[details.category] : t`Bez kategorii`}
                onPress={() => showPanel('category')}
              />
              <ListRow
                kind="link"
                label={t`Data`}
                value={dateText}
                hint={errorFor('date') ?? undefined}
                hintIsProblem
                onPress={() => showPanel('date')}
              />
              {actions.receiptPhotos ? (
                receipt.kind === 'none' ? (
                  <ListRow
                    kind="link"
                    label={t`Paragon`}
                    value={t`Dodaj zdjęcie`}
                    hint={receiptPhoto.error ?? undefined}
                    hintIsProblem
                    onPress={() => void receiptPhoto.choose()}
                  />
                ) : (
                  <ListRow
                    kind="link"
                    label={t`Paragon`}
                    accessibilityLabel={[t`Paragon`, t`Zdjęcie paragonu`, receiptPhoto.error].filter(Boolean).join(', ')}
                    hint={receiptPhoto.error ?? undefined}
                    hintIsProblem
                    trailing={<ReceiptThumbnail uri={receiptUri} />}
                    onPress={() => showPanel('receipt')}
                  />
                )
              ) : null}
            </ListGroup>
            <ListGroup>
              <EntryKindRow kind={form.kind ?? 'expense'} onChange={(kind) => update({ ...form, kind }, [])} />
            </ListGroup>
          </View>
        </FormScrollView>
      </View>
      {openPanel()}
      {actions.foreignCurrencies ? (
        <CurrencyPicker
          visible={currencyPickerOpen}
          currencies={entryCurrencies(group.baseCurrency)}
          selected={form.currency}
          onSelect={(currency) => update(withCurrency(form, currency, group.baseCurrency), ['amount', 'rate'])}
          onClose={() => setCurrencyPickerOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  sheet: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  form: {
    flex: 1,
  },
  loading: {
    padding: theme.space(6),
  },
  missing: {
    gap: theme.space(4),
    padding: theme.space(4),
    paddingTop: theme.space(6),
  },
  content: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingTop: theme.space(2),
    paddingBottom: theme.space(10),
  },
  value: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
