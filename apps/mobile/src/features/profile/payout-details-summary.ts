import type { PayoutDetails } from '@split-pay/shared';

/**
 * The "Dane do spłaty" row's value in Profile: the stored detail masked to its
 * last digits (the account number first), or `null` when none is stored.
 */
export function maskedPayoutDetails(details: PayoutDetails): string | null {
  if (details.bankAccount) return `•••• ${details.bankAccount.slice(-4)}`;
  if (details.blikPhone) return `BLIK •••• ${details.blikPhone.slice(-3)}`;
  return null;
}
