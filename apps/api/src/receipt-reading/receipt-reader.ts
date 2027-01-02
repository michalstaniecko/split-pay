import type { ReceiptReading, ReceiptReadingRequest } from '@split-pay/shared';
import type { TokenUsage } from '../ovh-ai/token-usage';

/**
 * Reads the lines of a receipt photo (ADR-0036). The provider is hidden behind
 * this port, like the photo bucket. Implementation: `ovhReceiptReader` (`./ovh`).
 */
export interface ReceiptReader {
  /**
   * Throws `UnreadableReceiptError` when the photo shows no lines, any other error when the
   * provider fails. `onUsage` gets what the request used, also when its answer turns out to be useless.
   */
  read(photo: ReceiptPhoto, request: ReceiptReadingRequest, onUsage: (usage: TokenUsage) => void): Promise<ReceiptReading>;
}

export interface ReceiptPhoto {
  jpeg: Uint8Array;
}

export class UnreadableReceiptError extends Error {
  constructor() {
    super('no receipt lines found on the photo');
    this.name = 'UnreadableReceiptError';
  }
}
