import type { PremiumStatus } from '@split-pay/shared';
import { mutationOptions, type QueryClient, queryOptions } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { meQuery } from '@/features/profile/me-query';
import { api } from '@/lib/api';
import { storePurchases } from './store-purchases';

/** The price, asked from the store anew each time the premium screen opens. */
export const premiumOfferQuery = (userId: string) =>
  queryOptions({
    queryKey: ['premium-offer', userId],
    queryFn: () => storePurchases.offer(userId),
    enabled: storePurchases.available,
    staleTime: 0,
    retry: 1,
  });

/** `unconfirmed`: paid, but the API could not check it yet; the store's webhook will switch access on. */
export type BuyResult = 'purchased' | 'unconfirmed' | 'pending' | 'cancelled';

/**
 * Starting the trial, buying and restoring. Each puts the new access into the cached `/me`.
 * `networkMode: 'always'`: offline they fail at once instead of waiting for the network.
 */
export function premiumMutations(queryClient: QueryClient, userId: string) {
  const remember = (premium: PremiumStatus) => {
    queryClient.setQueryData(meQuery().queryKey, (me) => me && { ...me, premium });
    return queryClient.invalidateQueries({ queryKey: meQuery().queryKey });
  };
  const checkPurchase = async () => {
    const premium = await parseResponse(api.me.premium.sync.$post());
    await remember(premium);
    return premium.access === 'purchased';
  };
  return {
    startTrial: mutationOptions({
      networkMode: 'always',
      mutationFn: async () => remember(await parseResponse(api.me.premium.trial.$post())),
    }),
    buy: mutationOptions({
      networkMode: 'always',
      mutationFn: async (): Promise<BuyResult> => {
        const outcome = await storePurchases.buy(userId);
        if (outcome !== 'completed') return outcome;
        const confirmed = await checkPurchase().catch(() => false);
        return confirmed ? 'purchased' : 'unconfirmed';
      },
    }),
    restore: mutationOptions({
      networkMode: 'always',
      mutationFn: async (): Promise<'restored' | 'nothing_to_restore'> => {
        await storePurchases.restore(userId);
        return (await checkPurchase()) ? 'restored' : 'nothing_to_restore';
      },
    }),
  };
}
