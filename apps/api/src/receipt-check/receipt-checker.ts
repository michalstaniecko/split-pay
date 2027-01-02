import type { TokenUsage } from '../ovh-ai/token-usage';

/**
 * Tells whether a photo shows a receipt (ADR-0037). The provider is hidden
 * behind this port, like the receipt reader. Implementation: `ovhReceiptChecker` (`./ovh`).
 */
export interface ReceiptChecker {
  /** Throws when the provider fails. `onUsage` gets what the request used, also when its answer is useless. */
  showsReceipt(jpeg: Uint8Array, onUsage: (usage: TokenUsage) => void): Promise<boolean>;
}
