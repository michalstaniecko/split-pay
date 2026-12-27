import type { PersonSettlement } from '@split-pay/shared';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DetailedError, type InferResponseType, parseResponse } from 'hono/client';
import { useCallback } from 'react';
import { groupKeys } from '@/features/groups/groups-query';
import { useLocale } from '@/i18n/locale-provider';
import { api } from '@/lib/api';
import { peopleView } from './people';

export const peopleKeys = {
  all: ['people'] as const,
};

/** Signed avatar URLs live 10 minutes; refresh before they run out (`photos-query.ts`). */
const AVATAR_URL_REFRESH_MS = 9 * 60 * 1000;

/** People I share an active group with and what is between us (GET /people); needs a connection. */
export const peopleQuery = () =>
  queryOptions({
    queryKey: peopleKeys.all,
    queryFn: () => parseResponse(api.people.$get()),
    refetchInterval: AVATAR_URL_REFRESH_MS,
  });
export type PeopleData = InferResponseType<typeof api.people.$get, 200>;
export type PersonGroup = PeopleData['people'][number]['groups'][number];
/** A shared group whose amount between us is known. */
export type CountedGroup = PersonGroup & { amount: number };

export function usePeople() {
  const { locale } = useLocale();
  const select = useCallback((data: PeopleData) => peopleView(data, locale), [locale]);
  return useQuery({ ...peopleQuery(), select });
}

/** Refetches people where they are shown; does nothing signed out, when no screen reads them. */
export function useRefreshPeople() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.refetchQueries({ queryKey: peopleKeys.all, type: 'active' }), [queryClient]);
}

/** Pins or unpins a person; shown at once and put back when the API refuses. */
export function useSetPinned() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, pinned }: { userId: string; pinned: boolean }) => {
      const pin = api.people[':userId'].pin;
      if (pinned) await parseResponse(pin.$put({ param: { userId } }));
      else await parseResponse(pin.$delete({ param: { userId } }));
    },
    onMutate: async ({ userId, pinned }) => {
      await queryClient.cancelQueries({ queryKey: peopleKeys.all });
      queryClient.setQueryData(peopleQuery().queryKey, (old) => {
        if (!old) return old;
        const others = old.pinned.filter((id) => id !== userId);
        return { ...old, pinned: pinned ? [...others, userId] : others };
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: peopleKeys.all }),
  });
}

export const isBalanceChanged = (error: unknown) =>
  error instanceof DetailedError &&
  error.statusCode === 409 &&
  (error.detail as { data?: { error?: string } } | undefined)?.data?.error === 'balance_changed';

/** Settlements just recorded with a person, for "Cofnij". */
export interface RecordedSettlement {
  groupId: string;
  entryId: string;
  version: number;
}

/** Refreshes people and every group's entries and balances after settlements appeared or went away. */
function useRefreshAfterSettlements() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: peopleKeys.all }),
      queryClient.invalidateQueries({ queryKey: groupKeys.all }),
    ]);
}

/** Settles the whole balance in one currency (POST /people/:userId/settlements): one settlement per group, all or none. */
export function useSettleWithPerson(userId: string) {
  const refresh = useRefreshAfterSettlements();
  return useMutation({
    mutationFn: async (input: PersonSettlement): Promise<RecordedSettlement[]> => {
      const { entries } = await parseResponse(
        api.people[':userId'].settlements.$post({ param: { userId }, json: input }),
      );
      return entries.map((e) => ({ groupId: e.groupId, entryId: e.id, version: e.version }));
    },
    // Also after a refusal: the sheet then shows the current amounts.
    onSettled: refresh,
  });
}

/** "Cofnij" after settling: deletes the settlements again. Deleting is idempotent, so a partly failed undo can be retried. */
export function useUndoSettlements() {
  const refresh = useRefreshAfterSettlements();
  return useMutation({
    mutationFn: async (settlements: readonly RecordedSettlement[]) => {
      await Promise.all(
        settlements.map(({ groupId, entryId, version }) =>
          parseResponse(
            api.groups[':groupId'].entries[':entryId'].$delete({
              param: { groupId, entryId },
              query: { baseVersion: String(version) },
            }),
          ),
        ),
      );
    },
    onSettled: refresh,
  });
}

/** "Przypomnij" about the whole balance in one currency. */
export function useNudgePerson(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (currency: string) =>
      parseResponse(api.people[':userId'].nudges.$post({ param: { userId }, json: { currency } })),
    // Also after a 429 (nudged from a group meanwhile): the button then reads "przypomniano dziś".
    onSettled: () => queryClient.invalidateQueries({ queryKey: peopleKeys.all }),
  });
}
