import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { File, UploadTask, UploadType } from 'expo-file-system';
import { parseResponse } from 'hono/client';
import { Platform } from 'react-native';
import { entryKeys } from '@/features/entries/entries-query';
import { groupKeys } from '@/features/groups/groups-query';
import { onGroupSource } from '@/features/offline/local-groups';
import { api } from '@/lib/api';
import { BucketUploadError, type LocalPhoto } from './photo-draft';

/**
 * Photos (ADR-0006): the API signs URLs, the phone uploads to and reads from
 * the private bucket directly. Read URLs live 10 minutes, so these queries
 * refresh in the background before they run out. They refetch on every mount,
 * like the entries, so a photo a moderator removed goes as fast as a redacted
 * title; images are cached by photo id (`cacheKey`), so a fresh URL doesn't
 * download the photo again.
 */
const URL_REFRESH_MS = 9 * 60 * 1000;
/** While the result of the receipt check is expected any moment (ADR-0037). */
const CHECK_REFRESH_MS = 5 * 1000;

export const photoKeys = {
  /** Under the entries key: every entry change refreshes the receipts too. */
  receipts: (groupId: string) => [...entryKeys.list(groupId), 'receipts'] as const,
  groupAvatars: (groupId: string) => [...groupKeys.detail(groupId), 'avatars'] as const,
  myAvatar: () => ['me', 'avatar'] as const,
};

/**
 * Signed URLs of the receipts of the group's live entries, by entry id; a local group has no photos (ADR-0021).
 * `removedByReport`: entries whose receipt an admin removed after a report (#220).
 * `underReview`: a photo of mine that doesn't look like a receipt and waits for an admin (ADR-0037).
 */
export const receiptsQuery = (groupId: string) =>
  queryOptions({
    queryKey: photoKeys.receipts(groupId),
    queryFn: () =>
      onGroupSource(groupId, {
        local: async () => ({ receipts: [], removedByReport: [] as string[] }),
        synced: () => parseResponse(api.groups[':groupId'].receipts.$get({ param: { groupId } })),
      }),
    select: (data) =>
      new Map(
        data.receipts.map((r) => [r.entryId, { photoId: r.photoId, url: r.url, underReview: r.check === 'under_review' }]),
      ),
    refetchInterval: (query) =>
      query.state.data?.receipts.some((r) => r.check === 'pending') ? CHECK_REFRESH_MS : URL_REFRESH_MS,
    retry: false,
  });

/**
 * Signed URLs of the avatars of the group's members, by member id; none in a local group (ADR-0021).
 * `removedByReport`: members whose avatar an admin removed after a report (#220).
 */
export const groupAvatarsQuery = (groupId: string) =>
  queryOptions({
    queryKey: photoKeys.groupAvatars(groupId),
    queryFn: () =>
      onGroupSource(groupId, {
        local: async () => ({ avatars: [], removedByReport: [] as string[] }),
        synced: () => parseResponse(api.groups[':groupId'].avatars.$get({ param: { groupId } })),
      }),
    select: (data) => new Map(data.avatars.map((a) => [a.memberId, a.url])),
    refetchInterval: URL_REFRESH_MS,
    retry: false,
  });

/** My avatar (Profile, inbox header); `null` = none. This `select` drops `removedByReport`; `AvatarSection` selects it itself. */
export const myAvatarQuery = () =>
  queryOptions({
    queryKey: photoKeys.myAvatar(),
    queryFn: () => parseResponse(api.me.avatar.$get()),
    select: (data) => data.avatar,
    refetchInterval: URL_REFRESH_MS,
    retry: false,
  });

/**
 * Sends a prepared photo to the bucket with a presigned PUT (ADR-0020): the
 * file is the body and `headers` (the signed content type) go as given.
 */
export async function uploadToBucket(
  upload: { method: 'PUT'; url: string; headers: Record<string, string> },
  photo: LocalPhoto,
) {
  if (Platform.OS === 'web') {
    const body = await (await fetch(photo.uri)).blob();
    const res = await fetch(upload.url, { method: upload.method, headers: upload.headers, body });
    if (!res.ok) throw new BucketUploadError(res.status);
    return;
  }
  // Streams the file from disk natively, as the raw body with its exact length.
  const task = new UploadTask(new File(photo.uri), upload.url, {
    httpMethod: upload.method,
    uploadType: UploadType.BINARY_CONTENT,
    headers: upload.headers,
    sessionType: 'foreground',
  });
  try {
    const res = await task.uploadAsync();
    if (res.status < 200 || res.status >= 300) throw new BucketUploadError(res.status);
  } finally {
    task.release();
  }
}

/**
 * Uploads a receipt for entry `entryId` (which may not exist yet) and returns
 * its photo id for the entry's `receiptPhotoId`. The API checks the uploaded
 * file before an entry can use it, so a problem shows while the form is still
 * open. Limits and a bad upload are refused with error codes (`photoProblem`);
 * a refused upload is gone, so trying again uploads the photo anew.
 */
export async function uploadReceipt(groupId: string, entryId: string, photo: LocalPhoto): Promise<string> {
  const receipts = api.groups[':groupId'].receipts.uploads;
  const issued = await parseResponse(
    receipts.$post({ param: { groupId }, json: { entryId, contentType: 'image/jpeg', size: photo.size } }),
  );
  await uploadToBucket(issued.upload, photo);
  await parseResponse(receipts[':photoId'].complete.$post({ param: { groupId, photoId: issued.photoId } }));
  return issued.photoId;
}

/** Every group's avatars (my avatar is shown in all of them). */
const isGroupAvatarsKey = (key: readonly unknown[]) => key[0] === 'groups' && key[2] === 'avatars';

/** Uploads a new avatar and makes it mine; the old one is deleted by the API. */
export function useSetAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (photo: LocalPhoto) => {
      const issued = await parseResponse(
        api.me.avatar.uploads.$post({ json: { contentType: 'image/jpeg', size: photo.size } }),
      );
      await uploadToBucket(issued.upload, photo);
      return parseResponse(api.me.avatar.$put({ json: { photoId: issued.photoId } }));
    },
    onSuccess: async (mine) => {
      queryClient.setQueryData(photoKeys.myAvatar(), mine);
      await queryClient.invalidateQueries({ predicate: (q) => isGroupAvatarsKey(q.queryKey) });
    },
  });
}

/** Removes my avatar (the initial shows again). */
export function useRemoveAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => parseResponse(api.me.avatar.$delete()),
    onSuccess: async (mine) => {
      queryClient.setQueryData(photoKeys.myAvatar(), mine);
      await queryClient.invalidateQueries({ predicate: (q) => isGroupAvatarsKey(q.queryKey) });
    },
  });
}
