import { useLingui } from '@lingui/react/macro';
import { type CurrencyCode, type ReceiptReading, type ReceiptReadingError } from '@split-pay/shared';
import { onlineManager, useMutation, useQueryClient } from '@tanstack/react-query';
import { DetailedError, parseResponse } from 'hono/client';
import { useRef } from 'react';
import { meQuery } from '@/features/profile/me-query';
import { useLocale } from '@/i18n/locale-provider';
import { api } from '@/lib/api';
import { type PhotoProblem, photoProblem, receiptPhotoIdToSave } from '../photos/photo-draft';
import { usePhotoProblemMessages } from '../photos/photo-messages';
import { uploadReceipt } from '../photos/photos-query';
import type { ReceiptSplitSession } from './receipt-split-session';

export type ReadingProblem =
  | { kind: 'offline' }
  | { kind: 'upload'; problem: PhotoProblem }
  | { kind: 'reading'; code: ReceiptReadingError };

/** Why no reading came back, for a translated message. */
export class ReceiptReadingProblem extends Error {
  constructor(readonly problem: ReadingProblem) {
    super(`receipt reading failed: ${problem.kind}`);
  }
}

const readingErrors: readonly ReceiptReadingError[] = [
  'receipt_reading_unavailable',
  'premium_required',
  'daily_reading_limit',
  'total_reading_limit',
  'receipt_unreadable',
  'receipt_reading_failed',
];

export function readingErrorCode(error: unknown): ReceiptReadingError {
  const detail = error instanceof DetailedError ? (error.detail as { data?: { error?: unknown } } | undefined) : undefined;
  const code = detail?.data?.error;
  return readingErrors.find((known) => known === code) ?? 'receipt_reading_failed';
}

async function uploadedPhotoId({ groupId, entryId, receipt, onUploaded }: ReceiptSplitSession): Promise<string> {
  const ready = receiptPhotoIdToSave(receipt);
  if (ready) return ready;
  if (receipt.kind !== 'local') throw new ReceiptReadingProblem({ kind: 'reading', code: 'receipt_unreadable' });
  try {
    const photoId = await uploadReceipt(groupId, entryId, receipt.photo);
    onUploaded(photoId);
    return photoId;
  } catch (error) {
    throw new ReceiptReadingProblem({ kind: 'upload', problem: photoProblem(error) });
  }
}

/** The trial ended or a purchase was refunded since `/me` was last read. */
const lostPremiumAccess = (error: unknown) =>
  error instanceof ReceiptReadingProblem && error.problem.kind === 'reading' && error.problem.code === 'premium_required';

/** Has the receipt read by the API (ADR-0036), uploading a photo that isn't in the bucket yet. */
export function useReceiptReading(session: ReceiptSplitSession, onRead: (reading: ReceiptReading) => void) {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  /** Trying again after a failed reading must not use up another upload of the entry's limit. */
  const uploadedId = useRef<string | null>(null);
  return useMutation({
    // Without this an offline press would wait for the network instead of saying so.
    networkMode: 'always',
    mutationFn: async (currency: CurrencyCode) => {
      if (!onlineManager.isOnline()) throw new ReceiptReadingProblem({ kind: 'offline' });
      const photoId = uploadedId.current ?? (await uploadedPhotoId(session));
      uploadedId.current = photoId;
      try {
        return await parseResponse(
          api.groups[':groupId'].receipts[':photoId'].reading.$post({
            param: { groupId: session.groupId, photoId },
            json: { language: locale, currency },
          }),
        );
      } catch (error) {
        throw new ReceiptReadingProblem({ kind: 'reading', code: readingErrorCode(error) });
      }
    },
    onSuccess: onRead,
    onError: (error) => {
      if (lostPremiumAccess(error)) void queryClient.invalidateQueries({ queryKey: meQuery().queryKey });
    },
  });
}

export function useReadingProblemMessage(): (error: unknown) => string {
  const { t } = useLingui();
  const photoMessages = usePhotoProblemMessages();
  const byCode: Record<ReceiptReadingError, string> = {
    receipt_reading_unavailable: t`Odczyt jest teraz niedostępny. Kwoty możesz wpisać ręcznie.`,
    premium_required: t`Odczyt kwot ze zdjęcia to funkcja Premium. Kwoty możesz wpisać ręcznie.`,
    daily_reading_limit: t`Twój dzienny limit odczytów został wykorzystany. Kwoty możesz wpisać ręcznie.`,
    total_reading_limit: t`Dzienny limit odczytów w całej aplikacji został wykorzystany. Kwoty możesz wpisać ręcznie.`,
    receipt_unreadable: t`Na zdjęciu nie widać pozycji paragonu. Kwoty możesz wpisać ręcznie.`,
    receipt_reading_failed: t`Nie udało się odczytać paragonu. Spróbuj ponownie albo wpisz kwoty ręcznie.`,
  };
  const offline = t`Odczyt wymaga internetu. Kwoty możesz wpisać ręcznie.`;
  return (error) => {
    if (!(error instanceof ReceiptReadingProblem)) return byCode.receipt_reading_failed;
    switch (error.problem.kind) {
      case 'offline':
        return offline;
      case 'upload':
        return photoMessages[error.problem.problem];
      case 'reading':
        return byCode[error.problem.code];
    }
  };
}
