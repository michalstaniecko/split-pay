/** Premium access of a User (ADR-0037): the free trial and the purchase, kept as entitlement grants. */
import { premiumTrialEnd } from '@split-pay/shared';
import { and, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { user, userEntitlements } from '../db/schema';
import type { PurchaseProvider } from './purchase-provider';

/** Starts the User's free trial; false when the account has already had it. */
export async function startPremiumTrial(db: Db, userId: string, now: Date): Promise<boolean> {
  const started = await db
    .insert(userEntitlements)
    .values({
      userId,
      entitlement: 'premium',
      source: 'trial',
      grantedBy: 'trial',
      grantedAt: now,
      expiresAt: premiumTrialEnd(now),
    })
    .onConflictDoNothing()
    .returning({ userId: userEntitlements.userId });
  return started.length > 0;
}

/**
 * Makes the User's purchase grant match the provider: a purchase adds it, a refund or a
 * transfer to another account removes it. Does nothing for an account that is not here.
 */
export async function syncPremiumPurchase(db: Db, provider: PurchaseProvider, userId: string): Promise<void> {
  const [known] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));
  if (!known) return;
  const purchase = await provider.premiumPurchaseOf(userId);
  if (!purchase) {
    await db
      .delete(userEntitlements)
      .where(
        and(
          eq(userEntitlements.userId, userId),
          eq(userEntitlements.entitlement, 'premium'),
          eq(userEntitlements.source, 'purchase'),
        ),
      );
    return;
  }
  const grant = { grantedBy: purchase.reference, grantedAt: purchase.purchasedAt, expiresAt: purchase.expiresAt };
  await db
    .insert(userEntitlements)
    .values({ userId, entitlement: 'premium', source: 'purchase', ...grant })
    .onConflictDoUpdate({
      target: [userEntitlements.userId, userEntitlements.entitlement, userEntitlements.source],
      set: grant,
    });
}
