export interface PremiumOffer {
  /** As the store shows it, in the buyer's currency. */
  price: string;
}

/** `pending`: the store waits for the payment, e.g. for a parent's approval or cash at a shop. */
export type PurchaseOutcome = 'completed' | 'pending' | 'cancelled';

export interface StorePurchases {
  /** Whether this build can sell at all. */
  available: boolean;
  /** Null when the store has nothing to sell. */
  offer(userId: string): Promise<PremiumOffer | null>;
  buy(userId: string): Promise<PurchaseOutcome>;
  /** Brings back a purchase made earlier with this store account. */
  restore(userId: string): Promise<void>;
}
