import { describe, expect, it } from 'vitest';
import { maskedPayoutDetails } from './payout-details-summary';

describe('maskedPayoutDetails', () => {
  it('shows only the last four digits of the account number', () => {
    expect(maskedPayoutDetails({ bankAccount: '61109010140000071219812874', blikPhone: '600700800' })).toBe('•••• 2874');
  });

  it('falls back to the BLIK phone, showing its last three digits', () => {
    expect(maskedPayoutDetails({ bankAccount: null, blikPhone: '+48600700800' })).toBe('BLIK •••• 800');
  });

  it('is empty when no detail is stored', () => {
    expect(maskedPayoutDetails({ bankAccount: null, blikPhone: null })).toBeNull();
  });
});
