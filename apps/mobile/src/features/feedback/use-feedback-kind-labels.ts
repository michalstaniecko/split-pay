import { useLingui } from '@lingui/react/macro';
import type { FeedbackKind } from '@split-pay/shared';

export function useFeedbackKindLabels(): Record<FeedbackKind, string> {
  const { t } = useLingui();
  return {
    feature: t`Nowa opcja`,
    improvement: t`Zmiana lub ulepszenie`,
    problem: t`Coś nie działa`,
  };
}
