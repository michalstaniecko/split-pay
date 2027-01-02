/** What a User has bought, as the provider knows it. */
export interface PremiumPurchase {
  /** For `grantedBy`, e.g. `revenuecat:tabwick_premium_lifetime`. */
  reference: string;
  purchasedAt: Date;
  /** Null for a one-time purchase. */
  expiresAt: Date | null;
}

/** Who keeps track of store purchases (ADR-0037). Users are known to it only by their id. */
export interface PurchaseProvider {
  /** The User's premium purchase, or null without one (never bought, or refunded). */
  premiumPurchaseOf(userId: string): Promise<PremiumPurchase | null>;
  /** Deletes what the provider keeps about a User whose account is gone. */
  forget(userId: string): Promise<void>;
}
