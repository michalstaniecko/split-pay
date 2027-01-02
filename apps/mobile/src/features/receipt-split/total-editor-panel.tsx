import { useLingui } from '@lingui/react/macro';
import { type MinorAmount, minorUnitDigits } from '@split-pay/shared';
import { useState } from 'react';
import { decimalSeparator } from '@/i18n/locale';
import { useLocale } from '@/i18n/locale-provider';
import { useFormatters } from '@/i18n/use-formatters';
import { parseAmountInput } from '../entries/amount-input';
import { AmountField } from './amount-field';
import { AmountKeypad } from './amount-keypad';
import { EditorActions } from './editor-actions';
import { afterKey } from './item-editor';
import { PanelFrame } from './panel-frame';
import { type ReceiptSplit, suggestedTotals } from './receipt-split';

/** The total of the receipt: the amount of the expense. */
export function TotalEditorPanel({
  split,
  onSave,
  onCancel,
}: {
  split: ReceiptSplit;
  onSave: (total: MinorAmount) => void;
  onCancel: () => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const { locale } = useLocale();
  /** `null` until the first key, which replaces the old total. */
  const [typed, setTyped] = useState<string | null>(null);
  const digits = minorUnitDigits(split.currency);
  const separator = decimalSeparator(locale);
  const total = typed === null ? split.total : parseAmountInput(typed, digits);
  return (
    <PanelFrame
      actions={
        <EditorActions onCancel={onCancel} onSave={() => total !== null && onSave(total)} canSave={total !== null} />
      }>
      <AmountField
        title={t`Suma paragonu`}
        amount={format.amount(total ?? 0, split.currency)}
        suggestions={suggestedTotals(split).map((amount) => ({
          label:
            amount === split.printedTotal
              ? t`Suma z paragonu: ${format.amount(amount, split.currency)}`
              : t`Suma pozycji: ${format.amount(amount, split.currency)}`,
          onPress: () => onSave(amount),
        }))}
      />
      <AmountKeypad separator={separator} onKey={(key) => setTyped(afterKey(typed ?? '', key, digits, separator))} />
    </PanelFrame>
  );
}
