import { QueryClient, QueryObserver, type QueryObserverOptions } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

const GROUP = '00000000-0000-4000-8000-0000000000g1';
const ENTRY = '00000000-0000-4000-8000-0000000000e1';
const MEMBER = '00000000-0000-4000-8000-0000000000m1';
const PHOTO = '00000000-0000-4000-8000-0000000000p1';
const URL = 'https://bucket.example/photo.jpg?signature=1';
const json = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

const photoApi = vi.hoisted(() => ({
  receipts: vi.fn<() => Promise<Response>>(),
  groupAvatars: vi.fn<() => Promise<Response>>(),
  myAvatar: vi.fn<() => Promise<Response>>(),
}));
vi.mock('@/lib/api', () => ({
  api: {
    groups: { ':groupId': { receipts: { $get: photoApi.receipts }, avatars: { $get: photoApi.groupAvatars } } },
    me: { avatar: { $get: photoApi.myAvatar } },
  },
}));
vi.mock('@/features/offline/local-groups', () => ({
  onGroupSource: (_groupId: string, source: { synced: () => unknown }) => source.synced(),
}));
vi.mock('@/features/groups/groups-query', () => ({ groupKeys: { detail: (id: string) => ['groups', id] } }));
vi.mock('@/features/entries/entries-query', () => ({ entryKeys: { list: (id: string) => ['groups', id, 'entries'] } }));
vi.mock('expo-file-system', () => ({}));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('./photo-draft', () => ({ BucketUploadError: Error }));

const { groupAvatarsQuery, myAvatarQuery, receiptsQuery } = await import('./photos-query');

/** What a screen shows once it has mounted and any refetch on mount has settled. */
async function openScreen<T>(client: QueryClient, options: QueryObserverOptions<any, any, T, any, any>) {
  const observer = new QueryObserver(client, options);
  const unsubscribe = observer.subscribe(() => {});
  await vi.waitFor(() => expect(observer.getCurrentResult().isFetching).toBe(false));
  const shown = observer.getCurrentResult().data;
  unsubscribe();
  return shown;
}

describe('photos removed by a moderator', () => {
  it('stop showing in a group reopened right after the removal', async () => {
    const client = new QueryClient();
    photoApi.receipts.mockResolvedValueOnce(
      json({ receipts: [{ entryId: ENTRY, photoId: PHOTO, url: URL }], removedByReport: [], expiresAt: '' }),
    );
    expect((await openScreen(client, receiptsQuery(GROUP)))?.has(ENTRY)).toBe(true);

    photoApi.receipts.mockResolvedValueOnce(json({ receipts: [], removedByReport: [ENTRY], expiresAt: '' }));
    expect((await openScreen(client, receiptsQuery(GROUP)))?.has(ENTRY)).toBe(false);
  });

  it('stop showing a member avatar in a group reopened right after the removal', async () => {
    const client = new QueryClient();
    photoApi.groupAvatars.mockResolvedValueOnce(
      json({ avatars: [{ memberId: MEMBER, photoId: PHOTO, url: URL }], removedByReport: [], expiresAt: '' }),
    );
    expect((await openScreen(client, groupAvatarsQuery(GROUP)))?.has(MEMBER)).toBe(true);

    photoApi.groupAvatars.mockResolvedValueOnce(json({ avatars: [], removedByReport: [MEMBER], expiresAt: '' }));
    expect((await openScreen(client, groupAvatarsQuery(GROUP)))?.has(MEMBER)).toBe(false);
  });

  it('stop showing my avatar on a Profile reopened right after the removal', async () => {
    const client = new QueryClient();
    photoApi.myAvatar.mockResolvedValueOnce(
      json({ avatar: { photoId: PHOTO, url: URL, expiresAt: '' }, removedByReport: false }),
    );
    expect(await openScreen(client, myAvatarQuery())).not.toBeNull();

    photoApi.myAvatar.mockResolvedValueOnce(json({ avatar: null, removedByReport: true }));
    expect(await openScreen(client, myAvatarQuery())).toBeNull();
  });
});

describe('the receipt check (ADR-0037)', () => {
  const receipts = (check: 'pending' | 'under_review' | null) =>
    json({ receipts: [{ entryId: ENTRY, photoId: PHOTO, url: URL, check }], removedByReport: [], expiresAt: '' });

  it('asks again within seconds only while the result is pending, and tells when an admin is to decide', async () => {
    const client = new QueryClient();
    const options = receiptsQuery(GROUP);
    const refreshMs = () => {
      const query = client.getQueryCache().find({ queryKey: options.queryKey });
      return typeof options.refetchInterval === 'function' ? options.refetchInterval(query as never) : options.refetchInterval;
    };
    photoApi.receipts.mockResolvedValueOnce(receipts('pending'));
    expect((await openScreen(client, options))?.get(ENTRY)).toMatchObject({ underReview: false });
    expect(refreshMs()).toBe(5_000);

    photoApi.receipts.mockResolvedValueOnce(receipts('under_review'));
    expect((await openScreen(client, options))?.get(ENTRY)).toMatchObject({ underReview: true });
    expect(refreshMs()).toBeGreaterThan(60_000);
  });
});
