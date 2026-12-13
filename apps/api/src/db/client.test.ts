import { sql } from 'drizzle-orm';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { testDatabaseUrl } from '../../test/env';
import { createDb } from './client';

// A database of its own, so terminating its connections can't disturb other tests.
const name = `splitpay_pool_${process.pid}_${Date.now()}`;
const url = (() => {
  const u = new URL(testDatabaseUrl());
  u.pathname = `/${name}`;
  return u.toString();
})();
// A separate connection that ends the pool's backends, as a Postgres restart would.
const admin = new Pool({ connectionString: testDatabaseUrl(), max: 1 });
const onConnectionError = vi.fn<(error: Error) => void>();
let target: ReturnType<typeof createDb> | undefined;

beforeAll(async () => {
  await admin.query(`CREATE DATABASE "${name}"`);
  target = createDb(url, { onConnectionError });
});

afterAll(async () => {
  await target?.pool.end();
  await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await admin.end();
});

const db = () => {
  if (!target) throw new Error('database not created');
  return target.db;
};

const backendPid = async (run: (query: ReturnType<typeof sql>) => Promise<{ rows: unknown[] }>) =>
  ((await run(sql`SELECT pg_backend_pid() AS pid`)).rows[0] as { pid: number }).pid;

const terminate = (pid: number) => admin.query('SELECT pg_terminate_backend($1)', [pid]);

describe('createDb', () => {
  it('survives Postgres ending an idle pooled connection and reconnects on the next query (#187)', async () => {
    onConnectionError.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const pid = await backendPid((q) => db().execute(q));

    await terminate(pid);
    // Without a listener this error would be an uncaught exception and fail the run.
    await vi.waitFor(() => expect(onConnectionError).toHaveBeenCalledTimes(1));
    expect(onConnectionError.mock.calls[0]?.[0].message).toMatch(/terminating connection due to administrator command/);

    const next = await backendPid((q) => db().execute(q));
    expect(next).not.toBe(pid);
  });

  it('survives Postgres ending a connection checked out for a transaction', async () => {
    onConnectionError.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      db().transaction(async (tx) => {
        const pid = await backendPid((q) => tx.execute(q));
        await terminate(pid);
        await vi.waitFor(() => expect(onConnectionError).toHaveBeenCalledTimes(1));
        await tx.execute(sql`SELECT 1`);
      }),
    ).rejects.toThrow();

    expect(onConnectionError).toHaveBeenCalledTimes(1);
    expect((await db().execute(sql`SELECT 1 AS one`)).rows).toEqual([{ one: 1 }]);
  });
});
