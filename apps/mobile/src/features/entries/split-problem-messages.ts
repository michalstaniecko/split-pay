import { useLingui } from '@lingui/react/macro';
import { useFormatters } from '@/i18n/use-formatters';
import type { PayersProblem, SplitProblem } from './split-form';

type Problem = SplitProblem | PayersProblem;

/** What doesn't add up yet, in full sentences for the payers and split panels. */
export function useProblemMessage(currency: string) {
  const { t } = useLingui();
  const format = useFormatters();
  return (problem: Problem): string | null => {
    const money = (minor: number) => format.amount(minor, currency);
    switch (problem.kind) {
      case 'noAmount':
        return null;
      case 'noParticipants':
        return t`Wybierz co najmniej jedną osobę.`;
      case 'noPayers':
        return t`Wpisz, ile zapłaciła co najmniej jedna osoba.`;
      case 'noPersonal':
        return t`Wpisz co najmniej jedną pozycję osobistą.`;
      case 'noCommonMembers':
        return t`Wybierz, kto dzieli część wspólną.`;
      case 'personalExceeds':
        return t`Pozycje osobiste (${money(problem.sum)}) przekraczają kwotę wydatku (${money(problem.amount)}).`;
      case 'exactMismatch':
      case 'payersMismatch': {
        const sum = money(problem.sum);
        const total = money(problem.amount);
        const diff = money(Math.abs(problem.amount - problem.sum));
        return problem.sum < problem.amount
          ? t`Kwoty sumują się do ${sum} z ${total} — brakuje ${diff}.`
          : t`Kwoty sumują się do ${sum} z ${total} — o ${diff} za dużo.`;
      }
    }
  };
}

/** The same in a few words, for a row of the expense form. */
export function useShortProblemMessage(currency: string) {
  const { t } = useLingui();
  const format = useFormatters();
  const problemMessage = useProblemMessage(currency);
  return (problem: Problem): string | null => {
    if (!('sum' in problem)) return problemMessage(problem);
    const difference = format.amount(Math.abs(problem.amount - problem.sum), currency);
    return problem.sum < problem.amount ? t`Brakuje ${difference}` : t`Za dużo o ${difference}`;
  };
}
