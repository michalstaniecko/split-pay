import { z } from 'zod';
import type { TokenUsage } from './token-usage';

export interface OvhVisionModelConfig {
  /** AI Endpoints access key. */
  token: string;
  /** Model id as listed by `GET <baseUrl>/models`; must accept images and a JSON schema. */
  model?: string | undefined;
  baseUrl?: string | undefined;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

export interface PhotoQuestion<Answer extends z.ZodType> {
  /** What the model is asked to do, for error messages ("read a receipt"). */
  purpose: string;
  jpeg: Uint8Array;
  instructions: string;
  answer: { name: string; schema: Answer };
  maxTokens: number;
  timeoutMs: number;
}

const DEFAULT_BASE_URL = 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1';
const DEFAULT_MODEL = 'qwen3-vl-30b-a3b';

const CompletionUsage = z.object({
  usage: z.object({ prompt_tokens: z.int().nonnegative(), completion_tokens: z.int().nonnegative() }),
});

const ChatCompletion = z.object({
  choices: z
    .array(z.object({ finish_reason: z.string().nullish(), message: z.object({ content: z.string() }) }))
    .min(1),
});

const dataUrl = (jpeg: Uint8Array) => `data:image/jpeg;base64,${Buffer.from(jpeg).toString('base64')}`;

/**
 * Asks a vision model on OVHcloud AI Endpoints about one photo, through its
 * OpenAI-compatible chat API with a JSON schema for the answer. Errors carry
 * only the status: never the key, the photo or the provider's response body.
 * `onUsage` gets what the request used, also when its answer is useless.
 */
export function ovhVisionModel(config: OvhVisionModelConfig) {
  const doFetch = config.fetch ?? ((url, init) => fetch(url, init));
  const url = `${(config.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '')}/chat/completions`;
  const model = config.model || DEFAULT_MODEL;
  return async <Answer extends z.ZodType>(
    question: PhotoQuestion<Answer>,
    onUsage: (usage: TokenUsage) => void,
  ): Promise<z.output<Answer>> => {
    const res = await doFetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${config.token}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(question.timeoutMs),
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: question.maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: dataUrl(question.jpeg) } },
              { type: 'text', text: question.instructions },
            ],
          },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: question.answer.name, strict: true, schema: z.toJSONSchema(question.answer.schema) },
        },
      }),
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw new Error(`OVHcloud AI Endpoints refused to ${question.purpose}: ${res.status}`);
    }
    const body: unknown = await res.json();
    const used = CompletionUsage.safeParse(body).data?.usage;
    if (used) onUsage({ model, inputTokens: used.prompt_tokens, outputTokens: used.completion_tokens });
    return parseAnswer(body, question);
  };
}

function parseAnswer<Answer extends z.ZodType>(body: unknown, { purpose, answer }: PhotoQuestion<Answer>): z.output<Answer> {
  const choice = ChatCompletion.safeParse(body).data?.choices[0];
  if (!choice) throw new Error(`OVHcloud AI Endpoints answered without a message when asked to ${purpose}`);
  if (choice.finish_reason === 'length') throw new Error(`OVHcloud AI Endpoints cut its answer short when asked to ${purpose}`);
  let json: unknown;
  try {
    json = JSON.parse(choice.message.content);
  } catch {
    throw new Error(`OVHcloud AI Endpoints answered with something other than JSON when asked to ${purpose}`);
  }
  const parsed = answer.schema.safeParse(json);
  if (!parsed.success) throw new Error(`OVHcloud AI Endpoints answered outside the schema when asked to ${purpose}`);
  return parsed.data;
}

/** Key, address and the model named by `modelVariable`; `undefined` without a key. */
export function ovhVisionModelConfigFromEnv(
  env: Record<string, string | undefined>,
  modelVariable: 'OVH_AI_RECEIPT_MODEL' | 'OVH_AI_RECEIPT_CHECK_MODEL',
): OvhVisionModelConfig | undefined {
  const token = env.OVH_AI_ENDPOINTS_ACCESS_TOKEN?.trim();
  if (!token) return undefined;
  return { token, model: env[modelVariable]?.trim(), baseUrl: env.OVH_AI_ENDPOINTS_URL?.trim() };
}
