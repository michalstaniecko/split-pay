import { useLingui } from '@lingui/react/macro';
import type { CurrencyCode } from '@split-pay/shared';
import { useFormatters } from '@/i18n/use-formatters';
import { itemMemberIds, type ReceiptItem } from './receipt-split';

/** An item for screen readers: what it is, how much, who it is for. */
export function useItemLabel(currency: CurrencyCode, nameOf: (memberId: string) => string) {
  const { t } = useLingui();
  const format = useFormatters();
  return (item: ReceiptItem): string => {
    const name = item.name ?? t`Kwota na paragonie`;
    const members = itemMemberIds(item).map(nameOf).join(', ');
    return [
      name,
      format.spokenAmount(item.amount, currency),
      members === '' ? t`nieprzypisane` : members,
      ...(item.unsure ? [t`kwota do sprawdzenia`] : []),
    ].join(', ');
  };
}
