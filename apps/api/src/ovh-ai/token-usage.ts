/** What one request cost, in the provider's tokens. */
export interface TokenUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
}
