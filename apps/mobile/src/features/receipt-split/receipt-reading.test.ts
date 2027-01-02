import { DetailedError } from 'hono/client';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({ api: {} }));
vi.mock('@/i18n/locale-provider', () => ({ useLocale: () => ({ locale: 'pl' }) }));
vi.mock('../photos/photos-query', () => ({ uploadReceipt: vi.fn() }));

const { readingErrorCode } = await import('./receipt-reading');

const apiError = (statusCode: number, data: unknown) =>
  new DetailedError(`${statusCode}`, { statusCode, detail: { data, statusText: '' } });

describe('readingErrorCode', () => {
  it('recognises the codes of the API', () => {
    expect(readingErrorCode(apiError(429, { error: 'daily_reading_limit', limit: 20 }))).toBe('daily_reading_limit');
    expect(readingErrorCode(apiError(429, { error: 'total_reading_limit', limit: 500 }))).toBe('total_reading_limit');
    expect(readingErrorCode(apiError(402, { error: 'premium_required' }))).toBe('premium_required');
    expect(readingErrorCode(apiError(422, { error: 'receipt_unreadable' }))).toBe('receipt_unreadable');
  });

  it('treats anything else as a failed reading', () => {
    expect(readingErrorCode(apiError(500, 'oops'))).toBe('receipt_reading_failed');
    expect(readingErrorCode(new TypeError('Network request failed'))).toBe('receipt_reading_failed');
  });
});
