import { useLingui } from '@lingui/react/macro';
import { useFeatureFlags } from '@/features/flags/feature-flags';
import { confirmAction } from '@/lib/confirm';
import { deviceStorage } from '@/lib/device-storage';

const KEY = 'photos.receipt-check-consent';
const GIVEN = 'given';

/**
 * Consent to having receipt photos checked by an AI model (ADR-0037), asked for
 * before the first one is added on this device and remembered once given.
 * Resolves `false` when declined: the photo is then not added. Nothing to ask
 * where the API doesn't check photos.
 */
export function useReceiptCheckConsent(): () => Promise<boolean> {
  const { t } = useLingui();
  const { receiptCheck } = useFeatureFlags();
  return async () => {
    if (!receiptCheck || deviceStorage.getItem(KEY) === GIVEN) return true;
    const given = await confirmAction({
      title: t`Sprawdzanie zdjęć przez AI`,
      message: t`Małą kopię każdego dodanego zdjęcia paragonu wysyłamy do OVHcloud (UE), gdzie model AI sprawdza, czy to paragon. Inne zdjęcia trafiają do moderatora. Bez Twojej zgody nie można dodać zdjęcia.`,
      confirmLabel: t`Zgadzam się`,
      cancelLabel: t`Nie zgadzam się`,
      destructive: false,
    });
    if (given) deviceStorage.setItem(KEY, GIVEN);
    return given;
  };
}
