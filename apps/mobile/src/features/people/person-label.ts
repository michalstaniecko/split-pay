import { t } from '@lingui/core/macro';
import type { Formatters } from '@/i18n/formatters';
import type { PersonView } from './people';

/** A person and their balance for screen readers, the currency spelled out (#36). Uses the active Lingui locale. */
export function personLabel(
  { name, balances, uncounted }: Pick<PersonView, 'name' | 'balances' | 'uncounted'>,
  spokenAmount: Formatters['spokenAmount'],
): string {
  if (balances.length === 0) return uncounted.length > 0 ? t`${name}: nie policzono salda` : t`${name}: rozliczono`;
  const parts = balances.map(({ currency, net }) => {
    const amount = spokenAmount(Math.abs(net), currency);
    if (net > 0) return t`należy ci się ${amount}`;
    return net < 0 ? t`do oddania ${amount}` : t`wychodzicie na zero`;
  });
  return `${name}: ${parts.join(', ')}`;
}
