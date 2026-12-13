import { MutationObserver, QueryClient } from '@tanstack/react-query';
import { DetailedError } from 'hono/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const USER = '00000000-0000-4000-8000-0000000000a1';
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const adFreeApi = vi.hoisted(() => ({
  list: vi.fn<() => Promise<Response>>(),
  grant: vi.fn<(req: unknown) => Promise<Response>>(),
  revoke: vi.fn<(req: unknown) => Promise<Response>>(),
}));
vi.mock('@/lib/api', () => ({
  api: {
    admin: {
      users: {
        'ad-free': { $get: adFreeApi.list, $post: adFreeApi.grant },
        ':userId': { 'ad-free': { $delete: adFreeApi.revoke } },
      },
    },
  },
}));
vi.mock('@/features/photos/photos-query', () => ({ photoKeys: {} }));

const { adFreeGrantsQuery, adFreeMutations, blockRefusal, isUnknownUserEmail, moderationKeys } = await import(
  './moderation-query'
);

const grant = {
  id: USER,
  email: 'ola@example.com',
  name: 'Ola',
  source: 'admin',
  grantedBy: 'admin@example.com',
  grantedAt: '2026-12-01T10:00:00.000Z',
  expiresAt: null,
  active: true,
};

/** A cache holding the ad-free list, `/me` and the admin action log, so invalidation is observable. */
function cacheWithListAndMe() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  queryClient.setQueryData(moderationKeys.adFree(), [grant]);
  queryClient.setQueryData(['me'], { id: USER, entitlements: [] });
  queryClient.setQueryData(moderationKeys.log(null), { pages: [], pageParams: [] });
  queryClient.setQueryData(moderationKeys.log(USER), { pages: [], pageParams: [] });
  return queryClient;
}
const isStale = (queryClient: QueryClient, queryKey: readonly unknown[]) =>
  queryClient.getQueryState(queryKey)?.isInvalidated ?? false;

describe('ad-free grants in the admin panel (#135)', () => {
  beforeEach(() => {
    adFreeApi.list.mockReset();
    adFreeApi.grant.mockReset();
    adFreeApi.revoke.mockReset();
  });

  it('lists the ad-free grants under the admin keys', async () => {
    adFreeApi.list.mockResolvedValue(json({ adFree: [grant] }));
    const options = adFreeGrantsQuery();

    expect(options.queryKey).toEqual(['admin', 'adFree']);
    expect(await new QueryClient().fetchQuery(options)).toEqual([grant]);
  });

  it('grants ad-free by email for good, then refreshes the list, the log and /me (an admin may grant themselves)', async () => {
    adFreeApi.grant.mockResolvedValue(json({ adFree: true, userId: USER }));
    const queryClient = cacheWithListAndMe();

    await new MutationObserver(queryClient, adFreeMutations(queryClient).grant).mutate('ola@example.com');

    expect(adFreeApi.grant).toHaveBeenCalledWith({ json: { email: 'ola@example.com', expiresAt: null } });
    expect(isStale(queryClient, moderationKeys.adFree())).toBe(true);
    expect(isStale(queryClient, ['me'])).toBe(true);
    expect(isStale(queryClient, moderationKeys.log(null))).toBe(true);
    expect(isStale(queryClient, moderationKeys.log(USER))).toBe(true);
  });

  it('revokes the admin grant, then refreshes the list, the log and /me', async () => {
    adFreeApi.revoke.mockResolvedValue(json({ adFree: false }));
    const queryClient = cacheWithListAndMe();

    await new MutationObserver(queryClient, adFreeMutations(queryClient).revoke).mutate(USER);

    expect(adFreeApi.revoke).toHaveBeenCalledWith({ param: { userId: USER } });
    expect(isStale(queryClient, moderationKeys.adFree())).toBe(true);
    expect(isStale(queryClient, ['me'])).toBe(true);
    expect(isStale(queryClient, moderationKeys.log(null))).toBe(true);
    expect(isStale(queryClient, moderationKeys.log(USER))).toBe(true);
  });

  it('tells a grant to an unknown email apart from other failures', async () => {
    const queryClient = cacheWithListAndMe();
    const grant = (status: number) => {
      adFreeApi.grant.mockResolvedValue(json({ error: status === 404 ? 'not_found' : 'boom' }, status));
      return new MutationObserver(queryClient, adFreeMutations(queryClient).grant).mutate('nobody@example.com');
    };

    const notFound = await grant(404).catch((e: unknown) => e);
    const serverError = await grant(500).catch((e: unknown) => e);

    expect(isUnknownUserEmail(notFound)).toBe(true);
    expect(isUnknownUserEmail(serverError)).toBe(false);
    expect(isStale(queryClient, moderationKeys.adFree())).toBe(false);
  });
});

describe('blocking from the admin panel', () => {
  const failure = (statusCode: number, data: unknown) =>
    new DetailedError(`${statusCode}`, { statusCode, detail: { data, statusText: '' } });

  it('tells an admin account (#165) and your own account apart from other failures', () => {
    expect(blockRefusal(failure(400, { error: 'cannot_block_admin' }))).toBe('admin');
    expect(blockRefusal(failure(400, { error: 'cannot_block_self' }))).toBe('self');
    expect(blockRefusal(failure(400, { error: 'invalid' }))).toBeUndefined();
    expect(blockRefusal(failure(500, { error: 'cannot_block_admin' }))).toBeUndefined();
    expect(blockRefusal(new Error('offline'))).toBeUndefined();
  });
});
