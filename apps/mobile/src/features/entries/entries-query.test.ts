import type { Entry } from '@split-pay/shared';
import { onlineManager } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LocalDb } from '../offline/local-db';
import { createLocalGroup } from '../offline/local-group-store';
import { nodeLocalDb } from '../offline/testing/node-local-db';

// The device database holds the local group; the user's cache holds the outbox.
const dbs = vi.hoisted(() => ({ device: null as LocalDb | null, user: null as LocalDb | null }));
const ME_USER = '00000000-0000-4000-8000-0000000000a1';
vi.mock('@/features/offline/local-session', () => ({
  deviceDbIfAny: async () => dbs.device,
  localDatabases: { hasUser: () => true, userDb: async () => dbs.user, userId: () => ME_USER },
}));
const { flushNow } = vi.hoisted(() => ({ flushNow: vi.fn(async () => undefined) }));
vi.mock('@/features/offline/sync', () => ({ flushNow, attemptSync: vi.fn(), syncGroup: vi.fn() }));
vi.mock('@/lib/api', () => ({ api: {} }));
vi.mock('@/features/groups/groups-query', () => ({
  groupKeys: { all: ['groups'], list: () => ['groups', 'list'], detail: (id: string) => ['groups', id] },
}));

const { changeEntry } = await import('./entries-query');

const LOCAL = '00000000-0000-4000-8000-000000000001';
const SYNCED = '00000000-0000-4000-8000-000000000002';
const ME = '00000000-0000-4000-8000-0000000000e1';

const entry = { id: '00000000-0000-4000-8000-0000000000f1', createdBy: ME_USER } as Entry;
/** Each place returns its own copy of the changed entry. */
const written = { local: { ...entry }, queued: { ...entry }, api: { ...entry } };

function change() {
  return {
    local: vi.fn(async () => written.local),
    queued: vi.fn(async () => written.queued),
    send: vi.fn(async () => written.api),
  };
}

describe('changeEntry: where a change of an entry is written', () => {
  beforeEach(async () => {
    dbs.device = await nodeLocalDb();
    dbs.user = await nodeLocalDb();
    flushNow.mockClear();
    await createLocalGroup(dbs.device, {
      id: LOCAL,
      name: 'Pizza',
      emoji: '🍕',
      color: '#E53935',
      baseCurrency: 'EUR',
      deviceMember: { id: ME, displayName: 'Michał' },
      people: [],
    });
  });
  afterEach(() => onlineManager.setOnline(true));

  it('writes a local group straight in the device database, offline too (ADR-0021)', async () => {
    onlineManager.setOnline(false);
    const write = change();

    expect(await changeEntry(LOCAL, entry, write)).toBe(written.local);
    expect(write.local).toHaveBeenCalledWith(dbs.device);
    expect(write.queued).not.toHaveBeenCalled();
    expect(write.send).not.toHaveBeenCalled();
    expect(flushNow).not.toHaveBeenCalled();
  });

  it('sends a synced change to the API when nothing makes it wait', async () => {
    const write = change();

    expect(await changeEntry(SYNCED, entry, write)).toBe(written.api);
    expect(write.local).not.toHaveBeenCalled();
    expect(write.queued).not.toHaveBeenCalled();
  });

  it('queues a synced change offline in the outbox and starts sending (ADR-0005)', async () => {
    onlineManager.setOnline(false);
    const write = change();

    expect(await changeEntry(SYNCED, entry, write)).toBe(written.queued);
    expect(write.queued).toHaveBeenCalledWith(dbs.user, expect.any(String));
    expect(write.send).not.toHaveBeenCalled();
    expect(flushNow).toHaveBeenCalled();
  });
});
