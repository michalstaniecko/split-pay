import { describe, expect, it } from 'vitest';
import { ovhReceiptReader, ovhReceiptReaderFromEnv } from './ovh';

const modelAnswer = {
  lines: [
    { item: 'Τζατζίκι', item_translation: 'tzatziki', price: '5.00', price_discount: null, row_bbox_2d: [1, 2, 3, 4], unsure: false },
  ],
  printed_currency: 'EUR',
  printed_total: '5.00',
};
const completion = (content: string, finish_reason = 'stop') =>
  Response.json({ choices: [{ finish_reason, message: { role: 'assistant', content } }] });
const ignoreUsage = () => {};
const photo = { jpeg: new Uint8Array([0xff, 0xd8]) };
const request = { language: 'pl', currency: 'EUR' } as const;

function readerAnswering(response: Response, config: { model?: string; baseUrl?: string } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const reader = ovhReceiptReader({
    token: 'secret-key',
    ...config,
    fetch: async (url, init) => {
      calls.push({ url, init });
      return response;
    },
  });
  return { reader, calls };
}

describe('ovhReceiptReader', () => {
  it('sends the photo with a JSON schema and returns the reading', async () => {
    const { reader, calls } = readerAnswering(completion(JSON.stringify(modelAnswer)));
    expect(await reader.read(photo, request, ignoreUsage)).toMatchObject({ currency: 'EUR', total: 500, lines: [{ amount: 500 }] });

    const [call] = calls;
    expect(call?.url).toBe('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions');
    expect(new Headers(call?.init.headers).get('authorization')).toBe('Bearer secret-key');
    const body = JSON.parse(String(call?.init.body));
    expect(body.messages[0].content[0].image_url.url).toBe('data:image/jpeg;base64,/9g=');
    expect(body.messages[0].content[1].text).toContain('Polish');
    expect(body.response_format.type).toBe('json_schema');
    expect(body.response_format.json_schema.schema.required).toEqual(['lines', 'printed_currency', 'printed_total']);
  });

  it('uses the configured model and address', async () => {
    const { reader, calls } = readerAnswering(completion(JSON.stringify(modelAnswer)), {
      model: 'Other-VL',
      baseUrl: 'https://ai.example/v1/',
    });
    await reader.read(photo, request, ignoreUsage);
    expect(calls[0]?.url).toBe('https://ai.example/v1/chat/completions');
    expect(JSON.parse(String(calls[0]?.init.body)).model).toBe('Other-VL');
  });

  it('reports the tokens, also of an answer it cannot use', async () => {
    const usage = { prompt_tokens: 2100, completion_tokens: 640 };
    const cutShort = Response.json({ choices: [{ finish_reason: 'length', message: { content: '{' } }], usage });
    const used: unknown[] = [];
    await expect(readerAnswering(cutShort).reader.read(photo, request, (u) => used.push(u))).rejects.toThrow('cut');
    expect(used).toEqual([{ model: 'qwen3-vl-30b-a3b', inputTokens: 2100, outputTokens: 640 }]);
  });

  it('reports a refusal by status only', async () => {
    const { reader } = readerAnswering(new Response('quota of project 123', { status: 429 }));
    await expect(reader.read(photo, request, ignoreUsage)).rejects.toThrow(/^OVHcloud AI Endpoints refused to read a receipt: 429$/);
  });

  it.each([
    ['cut short', completion('{"currency":', 'length')],
    ['not JSON', completion('Here is your receipt')],
    ['outside the schema', completion('{"lines":"none"}')],
    ['without a message', Response.json({ choices: [] })],
  ])('fails on an answer %s', async (_, response) => {
    await expect(readerAnswering(response).reader.read(photo, request, ignoreUsage)).rejects.toThrow('OVHcloud AI Endpoints');
  });
});

describe('ovhReceiptReaderFromEnv', () => {
  it('is off without an access key', () => {
    expect(ovhReceiptReaderFromEnv({})).toBeUndefined();
    expect(ovhReceiptReaderFromEnv({ OVH_AI_ENDPOINTS_ACCESS_TOKEN: ' ' })).toBeUndefined();
    expect(ovhReceiptReaderFromEnv({ OVH_AI_ENDPOINTS_ACCESS_TOKEN: 'key' })).toBeDefined();
  });
});
