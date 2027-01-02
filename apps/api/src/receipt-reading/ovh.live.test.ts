import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { ovhReceiptReaderFromEnv } from './ovh';

/**
 * Reads a real receipt with OVHcloud AI Endpoints and prints the result. It
 * costs a fraction of a cent and sends the photo to OVHcloud, so it runs by hand:
 *
 *   OVH_LIVE_RECEIPT=/path/to/receipt.jpg OVH_AI_ENDPOINTS_ACCESS_TOKEN=… \
 *     pnpm --filter @split-pay/api exec vitest run src/receipt-reading/ovh.live.test.ts
 */
const receiptPath = process.env.OVH_LIVE_RECEIPT;
const reader = ovhReceiptReaderFromEnv(process.env);

describe.skipIf(!receiptPath || !reader)('OVHcloud AI Endpoints (live)', () => {
  it('reads the lines of a receipt', { timeout: 90_000 }, async () => {
    const jpeg = new Uint8Array(await readFile(receiptPath!));
    const reading = await reader!.read({ jpeg }, { language: 'pl', currency: 'EUR' }, (usage) => console.log(usage));
    console.table(reading.lines.map(({ box, ...line }) => ({ ...line, placed: box !== null })));
    console.log({
      currency: reading.currency,
      total: reading.total,
      sum: reading.lines.reduce((sum, line) => sum + line.amount, 0),
    });
    expect(reading.lines.length).toBeGreaterThan(0);
  });
});
