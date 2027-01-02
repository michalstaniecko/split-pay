import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ovhReceiptCheckerFromEnv } from './ovh';

/**
 * Checks real photos with OVHcloud AI Endpoints. It costs a fraction of a cent
 * and sends the photos to OVHcloud, so it runs by hand. The folder holds JPEGs:
 * names starting with `receipt` must pass, all others must be flagged.
 *
 *   OVH_LIVE_CHECK_PHOTOS=/path/to/folder OVH_AI_ENDPOINTS_ACCESS_TOKEN=… \
 *     pnpm --filter @split-pay/api exec vitest run src/receipt-check/ovh.live.test.ts
 */
const folder = process.env.OVH_LIVE_CHECK_PHOTOS;
const checker = ovhReceiptCheckerFromEnv(process.env);

describe.skipIf(!folder || !checker)('OVHcloud AI Endpoints receipt check (live)', () => {
  it('tells receipts from other photos', { timeout: 300_000 }, async () => {
    const results = [];
    for (const name of (await readdir(folder!)).filter((file) => /\.jpe?g$/i.test(file)).sort()) {
      let tokens = 0;
      const showsReceipt = await checker!.showsReceipt(new Uint8Array(await readFile(join(folder!, name))), (usage) => {
        tokens = usage.inputTokens + usage.outputTokens;
      });
      results.push({ name, showsReceipt, expected: name.startsWith('receipt'), tokens });
    }
    console.table(results);
    expect(results.length).toBeGreaterThan(0);
    expect(results.filter((result) => result.showsReceipt !== result.expected)).toEqual([]);
  });
});
