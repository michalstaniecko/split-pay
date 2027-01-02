import { Platform } from 'react-native';
import Purchases, { type PurchasesError, type PurchasesPackage } from 'react-native-purchases';
import type { PremiumOffer, StorePurchases } from './store-purchases-port';

/** Read literally so Expo inlines them. Public SDK keys: they can only start purchases. */
const API_KEY =
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
    : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

let configuredFor: string | null = null;

/** RevenueCat starts only once someone opens the premium screen, and knows them only by their user id. */
async function identify(userId: string): Promise<void> {
  if (configuredFor === userId) return;
  if (configuredFor === null) Purchases.configure({ apiKey: API_KEY!, appUserID: userId });
  else await Purchases.logIn(userId);
  configuredFor = userId;
}

/** The one-time purchase in the current offering of the RevenueCat project. */
async function lifetimePackage(): Promise<PurchasesPackage | null> {
  return (await Purchases.getOfferings()).current?.lifetime ?? null;
}

const errorCode = (error: unknown) => (error as Partial<PurchasesError> | null)?.code;

/** Premium in the App Store and Google Play (ADR-0037). The API, not this module, decides who has access. */
export const storePurchases: StorePurchases = {
  available: !!API_KEY,
  async offer(userId): Promise<PremiumOffer | null> {
    await identify(userId);
    const lifetime = await lifetimePackage();
    return lifetime && { price: lifetime.product.priceString };
  },
  async buy(userId) {
    await identify(userId);
    const lifetime = await lifetimePackage();
    if (!lifetime) throw new Error('The store offers no lifetime package');
    try {
      await Purchases.purchasePackage(lifetime);
      return 'completed';
    } catch (error) {
      switch (errorCode(error)) {
        case Purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR:
          return 'cancelled';
        case Purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR:
          return 'pending';
        // Google Play refuses to sell a one-time product twice; the earlier purchase counts.
        case Purchases.PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR:
          await Purchases.restorePurchases();
          return 'completed';
        default:
          throw error;
      }
    }
  },
  async restore(userId) {
    await identify(userId);
    await Purchases.restorePurchases();
  },
};
