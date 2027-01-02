import { useLingui } from '@lingui/react/macro';
import type { PremiumStatus } from '@split-pay/shared';
import { useFormatters } from '@/i18n/use-formatters';

/** My premium access in a few words, for the Profile row. */
export function usePremiumSummary(status: PremiumStatus | undefined): string | undefined {
  const { t } = useLingui();
  const format = useFormatters();
  if (!status) return undefined;
  if (status.access === 'none') return status.trialAvailable ? t`Wypróbuj za darmo` : t`Wyłączone`;
  return status.endsAt ? t`do ${format.day(status.endsAt)}` : t`Włączone`;
}
