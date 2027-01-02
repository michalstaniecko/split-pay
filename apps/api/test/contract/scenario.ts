import { type ContractRequest, type Exchange, type Person, type ReadAs } from './exchange';
import { emailOf, signInBody } from './contract-app';

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;
const DAY = '2026-07-11';
const PHOTO = { contentType: 'image/jpeg', size: 1000 };

export interface ScenarioApi {
  send(request: ContractRequest): Promise<Exchange['response']>;
  /** Whether the API being recorded has the route: one added after a release is not in that release's recording. */
  hasRoute(path: string): boolean;
}

/**
 * What the app does with the API, one request after another. Recorded once per
 * release (`pnpm --filter @split-pay/api contract:record`), so when the app
 * starts using a route, or sends a new shape to one, add it here.
 *
 * Ids the app generates grow with every request: rows written in the same
 * millisecond are ordered by id, and must come back in the same order.
 */
export async function playScenario({ send, hasRoute }: ScenarioApi) {
  const as =
    (person: Person | null) =>
    async <T = unknown>(method: string, path: string, body?: unknown, readAs?: ReadAs): Promise<T> =>
      (await send({ as: person, method, path, ...(body === undefined ? {} : { body }), ...(readAs ? { readAs } : {}) })).body as T;
  const [signedOut, ania, bartek, kasia] = [as(null), as('ania'), as('bartek'), as('kasia')];

  await signedOut('GET', '/app-config', undefined, 'appConfig');
  await signedOut('GET', '/flags');
  await signedOut('GET', '/groups');
  for (const person of ['ania', 'bartek', 'kasia'] as const) {
    await signedOut('POST', '/api/auth/email-otp/send-verification-otp', { email: emailOf(person), type: 'sign-in' });
    await signedOut('POST', '/api/auth/sign-in/email-otp', signInBody(person));
  }
  await ania('GET', '/api/auth/get-session');
  await ania('POST', '/api/auth/update-user', { name: 'Ania' });

  await ania('GET', '/me');
  await ania('GET', '/me/payout-details');
  if (hasRoute('/me/premium/trial')) {
    await ania('POST', '/me/premium/trial');
    await ania('POST', '/me/premium/trial');
    await ania('POST', '/me/premium/sync');
  }
  await ania('PUT', '/me/payout-details', { bankAccount: 'PL61109010140000071219812874', blikPhone: '+48600100200' });
  await ania('GET', '/me/notifications');
  await ania('PUT', '/me/notifications', { enabled: true });
  await ania('PUT', '/me/push-tokens', { token: 'ExponentPushToken[ania]', platform: 'ios', locale: 'pl' });
  const avatar = await ania<{ photoId: string }>('POST', '/me/avatar/uploads', PHOTO);
  await ania('PUT', '/me/avatar', { photoId: avatar.photoId });
  await ania('GET', '/me/avatar');
  await ania('GET', '/rates/2026-07-12?base=PLN', undefined, 'rateTable');

  const groupId = id(100);
  const group = `/groups/${groupId}`;
  const trip = await ania<{ ownerMemberId: string }>('POST', '/groups', {
    id: groupId,
    name: 'Mazury',
    emoji: '⛵',
    color: '#1E88E5',
    baseCurrency: 'PLN',
    startDate: '2026-07-10',
    endDate: '2026-07-14',
  });
  const aniaMember = trip.ownerMemberId;
  await ania('GET', '/groups');
  await ania('GET', group);
  const [bartekMember, olaMember] = [id(101), id(102)];
  await ania('POST', `${group}/members`, { id: bartekMember, displayName: 'Bartek' });
  await ania('POST', `${group}/members`, { id: olaMember, displayName: 'Ola', attendance: [{ from: '2026-07-10', to: '2026-07-11' }] });
  await ania('PATCH', `${group}/members/${olaMember}`, { displayName: 'Aleksandra' });
  await ania('PUT', `${group}/members/${olaMember}/attendance`, { attendance: [{ from: '2026-07-12', to: '2026-07-14' }] });

  const link = await ania<{ token: string }>('GET', `${group}/link`);
  await ania('GET', `${group}/members/${bartekMember}/claim-link`);
  await bartek('GET', `/links/${link.token}`);
  await bartek('POST', `/links/${link.token}/claim`, { memberId: bartekMember });
  const joined = await kasia<{ memberId: string }>('POST', `/links/${link.token}/join`);
  await ania('GET', `${group}/claims`);
  await bartek('GET', `${group}/members/${aniaMember}/payout-details`);
  await bartek('GET', `${group}/avatars`);
  await bartek('GET', `${group}/notifications`);
  await bartek('PUT', `${group}/notifications`, { enabled: false });

  const receipt = await ania<{ photoId: string }>('POST', `${group}/receipts/uploads`, { entryId: id(201), ...PHOTO });
  await ania('POST', `${group}/receipts/uploads/${receipt.photoId}/complete`);
  await ania('POST', `${group}/receipts/${receipt.photoId}/reading`, { language: 'pl', currency: 'PLN' });
  const paidByAnia = (amount: number) => ({ payers: [{ memberId: aniaMember, amount }] });
  const entry = { date: DAY, currency: 'PLN', rateToBase: '1', receiptPhotoId: null };
  const pizza = {
    ...entry,
    kind: 'expense',
    id: id(201),
    title: 'Pizza',
    amount: 9_000,
    category: 'food',
    receiptPhotoId: receipt.photoId,
    ...paidByAnia(9_000),
    split: { mode: 'equal', memberIds: [aniaMember, bartekMember, olaMember] },
  };
  const added = [
    pizza,
    {
      ...entry,
      kind: 'expense',
      id: id(202),
      title: 'Paliwo',
      amount: 5_000,
      currency: 'EUR',
      rateToBase: '4.3157',
      category: 'transport',
      ...paidByAnia(5_000),
      split: { mode: 'exact', amounts: [{ memberId: aniaMember, amount: 2_000 }, { memberId: bartekMember, amount: 3_000 }] },
    },
    {
      ...entry,
      kind: 'expense',
      id: id(203),
      title: 'Domek',
      amount: 30_000,
      category: 'accommodation',
      payers: [{ memberId: aniaMember, amount: 10_000 }, { memberId: bartekMember, amount: 20_000 }],
      split: { mode: 'shares', weights: [{ memberId: aniaMember, weight: 2 }, { memberId: bartekMember, weight: 1 }] },
    },
    {
      ...entry,
      kind: 'expense',
      id: id(204),
      title: 'Zakupy',
      amount: 8_000,
      category: 'groceries',
      ...paidByAnia(8_000),
      split: {
        mode: 'commonPlusPersonal',
        commonMemberIds: [aniaMember, bartekMember],
        personal: [{ memberId: olaMember, amount: 1_500 }],
      },
    },
    {
      ...entry,
      kind: 'income',
      id: id(205),
      title: 'Zwrot kaucji',
      amount: 4_000,
      category: 'accommodation',
      recipients: [{ memberId: bartekMember, amount: 4_000 }],
      split: { mode: 'equal', memberIds: [aniaMember, bartekMember] },
    },
  ];
  for (const newEntry of added) await ania('POST', `${group}/entries`, newEntry, 'entry');
  const { receiptPhotoId: _, ...money } = entry;
  const payback = { ...money, kind: 'settlement', id: id(206), amount: 1_000, from: bartekMember, to: aniaMember, expenseId: id(201) };
  await bartek('POST', `${group}/entries`, payback, 'entry');

  await ania('PUT', `${group}/entries/${id(201)}`, { baseVersion: 1, entry: { ...pizza, title: 'Pizza i cola' } }, 'entry');
  await bartek('PUT', `${group}/entries/${id(201)}`, { baseVersion: 1, entry: { ...pizza, title: 'Obiad' } }, 'entryConflict');
  await ania('DELETE', `${group}/entries/${id(205)}?baseVersion=1`, undefined, 'entry');
  await ania('POST', `${group}/entries/${id(205)}/restore`, { baseVersion: 1 }, 'entry');
  await ania('DELETE', `${group}/entries/${id(204)}?baseVersion=1`, undefined, 'entry');

  await bartek('GET', '/groups');
  await bartek('GET', `${group}/receipts`);
  const delta = await bartek<{ cursor: string }>('GET', `${group}/sync`, undefined, 'groupDelta');
  await bartek('GET', `${group}/sync?since=${encodeURIComponent(delta.cursor)}`, undefined, 'groupDelta');
  await bartek('GET', `${group}/balances`);
  await ania('PATCH', `${group}/settings`, { simplifyDebts: false });
  await bartek('GET', `${group}/balances`);
  await bartek('GET', `${group}/stats`);
  await ania('GET', `${group}/nudges`);
  await ania('POST', `${group}/nudges`, { memberId: bartekMember });

  if (hasRoute('/people')) {
    const { people } = await ania<{ people: { userId: string; displayName: string | null; groups: { amount: number }[] }[] }>('GET', '/people');
    const bartekUser = people.find((person) => person.displayName === 'Bartek')!;
    const owedByBartek = bartekUser.groups[0]!.amount;
    await ania('PUT', `/people/${bartekUser.userId}/pin`);
    await ania('DELETE', `/people/${bartekUser.userId}/pin`);
    await ania('POST', `/people/${bartekUser.userId}/nudges`, { currency: 'PLN' });
    await ania('POST', `/people/${bartekUser.userId}/settlements`, {
      currency: 'PLN',
      today: DAY,
      settlements: [{ id: id(301), groupId, amount: owedByBartek }],
    });
  }

  await kasia('POST', '/reports', { kind: 'entry', groupId, entryId: id(202), reason: 'spam', details: 'reklama' });
  await kasia('POST', '/reports', { kind: 'member', groupId, memberId: olaMember, reason: 'other', details: '' });
  await kasia('POST', '/reports', { kind: 'group', groupId, reason: 'other', details: '' });
  await kasia('POST', '/reports', { kind: 'photo', photoId: receipt.photoId, reason: 'privacy', details: '' });

  if (hasRoute('/feedback')) await kasia('POST', '/feedback', { kind: 'feature', message: 'Eksport do CSV' });

  const changes = await ania<{ id: string; kind: string }[]>('GET', `${group}/changes`, undefined, 'changes');
  await ania('GET', `${group}/changes?entryId=${id(201)}`, undefined, 'changes');
  const latest = (kind: string) => changes.find((change) => change.kind === kind)!.id;
  await ania('POST', `${group}/changes/${latest('settings.update')}/undo`, undefined);
  await ania('POST', `${group}/changes/${latest('member.add')}/undo`, undefined);

  await ania('POST', `${group}/members/${joined.memberId}/remove`);
  await kasia('GET', group);
  await kasia('POST', `/links/${link.token}/join`);
  await kasia('POST', `${group}/leave`);
  await bartek('POST', `${group}/leave`);
  const [claim] = await ania<{ id: string }[]>('GET', `${group}/claims`);
  await ania('POST', `${group}/claims/${claim!.id}/undo`);

  await ania('GET', '/activity/latest');
  await ania('GET', '/activity', undefined, 'changes');
  await ania('PUT', `${group}/archive`);
  await ania('POST', `${group}/entries`, { ...pizza, id: id(208) });
  await ania('DELETE', `${group}/archive`);
  await ania('POST', `${group}/link/revoke`);
  await ania('DELETE', group);

  await kasia('POST', '/quick-bills', {
    groupId: id(400),
    expenseId: id(401),
    title: 'Kolacja',
    amount: 12_000,
    currency: 'PLN',
    date: DAY,
    color: '#1E88E5',
    people: [{ id: id(402), displayName: 'Tomek' }],
  });
  await ania('DELETE', '/me/avatar');
  await ania('DELETE', '/me/push-tokens', { token: 'ExponentPushToken[ania]' });
  await kasia('DELETE', '/me', { removeName: true });
  await bartek('POST', '/api/auth/sign-out', {});
}
