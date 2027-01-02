import type { PremiumStatus } from '@split-pay/shared';
import { MutationObserver, QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => ({ available: true, offer: vi.fn(), buy: vi.fn(), restore: vi.fn() }));
const premiumApi = vi.hoisted(() => ({ trial: vi.fn(), sync: vi.fn() }));
vi.mock('./store-purchases', () => ({ storePurchases: store }));
vi.mock('@/lib/api', () => ({
  api: { me: { $get: vi.fn(), premium: { trial: { $post: premiumApi.trial }, sync: { $post: premiumApi.sync } } } },
}));

const { premiumMutations } = await import('./premium-actions');

const USER = '00000000-0000-4000-8000-0000000000a1';
const none: PremiumStatus = { access: 'none', endsAt: null, trialAvailable: true };
const purchased: PremiumStatus = { ...none, access: 'purchased' };
const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  queryClient.setQueryData(['me'], { id: USER, premium: none });
  const mutations = premiumMutations(queryClient, USER);
  return {
    access: () => queryClient.getQueryData<{ premium: PremiumStatus }>(['me'])?.premium.access,
    startTrial: () => new MutationObserver(queryClient, mutations.startTrial).mutate(),
    buy: () => new MutationObserver(queryClient, mutations.buy).mutate(),
    restore: () => new MutationObserver(queryClient, mutations.restore).mutate(),
  };
}

beforeEach(() => vi.resetAllMocks());

describe('premium mutations', () => {
  it('gives access as soon as the trial starts', async () => {
    premiumApi.trial.mockResolvedValue(answer({ access: 'trial', endsAt: '2027-01-16T12:00:00.000Z', trialAvailable: false }));
    const { startTrial, access } = setup();
    await startTrial();
    expect(access()).toBe('trial');
  });

  it('has the API check a purchase before it counts', async () => {
    store.buy.mockResolvedValue('completed');
    premiumApi.sync.mockResolvedValue(answer(purchased));
    const { buy, access } = setup();
    expect(await buy()).toBe('purchased');
    expect(access()).toBe('purchased');
  });

  it('never calls a paid purchase a failure when the API cannot check it yet', async () => {
    store.buy.mockResolvedValue('completed');
    premiumApi.sync.mockResolvedValueOnce(answer({ error: 'purchase_check_failed' }, 502)).mockResolvedValueOnce(answer(none));
    const { buy } = setup();
    expect(await buy()).toBe('unconfirmed');
    expect(await buy()).toBe('unconfirmed');
  });

  it.each(['cancelled', 'pending'] as const)('checks nothing when the purchase is %s', async (outcome) => {
    store.buy.mockResolvedValue(outcome);
    expect(await setup().buy()).toBe(outcome);
    expect(premiumApi.sync).not.toHaveBeenCalled();
  });

  it('tells whether there was a purchase to restore', async () => {
    premiumApi.sync.mockResolvedValueOnce(answer(none)).mockResolvedValueOnce(answer(purchased));
    const { restore } = setup();
    expect(await restore()).toBe('nothing_to_restore');
    expect(await restore()).toBe('restored');
  });
});
