import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { ovhReceiptChecker, ovhReceiptCheckerFromEnv } from './ovh';

const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#ddd' } }).jpeg().toBuffer();
const ignoreUsage = () => {};

function checkerAnswering(content: string) {
  const bodies: any[] = [];
  const checker = ovhReceiptChecker({
    token: 'secret-key',
    fetch: async (_url, init) => {
      bodies.push(JSON.parse(String(init.body)));
      return Response.json({
        choices: [{ finish_reason: 'stop', message: { content } }],
        usage: { prompt_tokens: 500, completion_tokens: 20 },
      });
    },
  });
  return { checker, bodies };
}

describe('ovhReceiptChecker', () => {
  it.each([true, false])('sends a small copy of the photo and returns the verdict (%s)', async (verdict) => {
    const { checker, bodies } = checkerAnswering(JSON.stringify({ description: 'x', proof_of_purchase: verdict }));
    const used: unknown[] = [];
    expect(await checker.showsReceipt(await photo(1200, 1600), (usage) => used.push(usage))).toBe(verdict);
    expect(used).toEqual([{ model: 'qwen3-vl-30b-a3b', inputTokens: 500, outputTokens: 20 }]);
    const sent = Buffer.from(bodies[0].messages[0].content[0].image_url.url.split(',')[1], 'base64');
    expect(await sharp(sent).metadata()).toMatchObject({ format: 'jpeg', width: 576, height: 768 });
  });

  it('says that a file which is not an image is not a receipt, without asking the model', async () => {
    const { checker, bodies } = checkerAnswering('{}');
    expect(await checker.showsReceipt(Buffer.from('not a photo'), ignoreUsage)).toBe(false);
    expect(bodies).toEqual([]);
  });

  it('fails on an answer outside the schema instead of flagging the photo', async () => {
    const { checker } = checkerAnswering('{"description":"x"}');
    await expect(checker.showsReceipt(await photo(10, 10), ignoreUsage)).rejects.toThrow('check a receipt photo');
  });
});

describe('ovhReceiptCheckerFromEnv', () => {
  const key = { OVH_AI_ENDPOINTS_ACCESS_TOKEN: 'key' };
  it('is on with an access key unless turned off', () => {
    expect(ovhReceiptCheckerFromEnv({})).toBeUndefined();
    expect(ovhReceiptCheckerFromEnv(key)).toBeDefined();
    expect(ovhReceiptCheckerFromEnv({ ...key, RECEIPT_CHECK: 'off' })).toBeUndefined();
    expect(() => ovhReceiptCheckerFromEnv({ ...key, RECEIPT_CHECK: 'no' })).toThrow('RECEIPT_CHECK');
  });
});
