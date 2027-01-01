import type { Member } from '@split-pay/shared';
import type { Named } from '../groups/member-name';
import type { ReceiptDraft } from '../photos/photo-draft';
import type { ReceiptSplit } from './receipt-split';

/** What the expense form hands to the receipt split screen it opens, and how the screen answers. */
export interface ReceiptSplitSession {
  groupId: string;
  entryId: string;
  receipt: ReceiptDraft;
  photoUri: string;
  split: ReceiptSplit;
  members: readonly Named<Member>[];
  myMemberId: string | null;
  /** The single payer; `null` when several people paid, so nobody can take the unassigned part alone. */
  payerMemberId: string | null;
  /** Reading needs the photo in the bucket; the form then saves this upload instead of a second one. */
  onUploaded: (photoId: string) => void;
  onDone: (split: ReceiptSplit) => void;
}

let session: ReceiptSplitSession | null = null;

/**
 * The open receipt split, in memory only: a route's params can't carry the
 * form's state. The form stays mounted below the screen and gets the result.
 */
export const receiptSplitSession = {
  get: (): ReceiptSplitSession | null => session,
  open: (next: ReceiptSplitSession) => {
    session = next;
  },
};
