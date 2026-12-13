import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export interface CreateDbOptions {
  /**
   * Called once per pooled connection that Postgres ends or that breaks (restart,
   * `pg_terminate_backend`, network). The pool drops that connection and opens a new one
   * on the next query, so the error is only reported, never thrown.
   */
  onConnectionError?: (error: Error) => void;
}

/**
 * Opens a connection pool. The caller owns the pool and must `end()` it.
 *
 * A `pg` client whose connection dies emits `'error'`; with no listener that is an
 * uncaught exception that kills the process (#187). Idle clients forward it to the pool,
 * checked-out ones (transactions, the migration lock) only to themselves, so both get a
 * listener here.
 */
export const createDb = (url: string, { onConnectionError }: CreateDbOptions = {}) => {
  const pool = new Pool({ connectionString: url });
  pool.on('connect', (client) => {
    let reported = false;
    // One connection can emit several errors (the server's message, then the socket end).
    client.on('error', (error) => {
      if (reported) return;
      reported = true;
      console.error('[db] connection lost:', error.message);
      onConnectionError?.(error);
    });
  });
  // The idle client's own listener above has already reported it; this only keeps the
  // pool's re-emitted `'error'` from crashing the process.
  pool.on('error', () => {});
  const db = drizzle({ client: pool, schema, casing: 'snake_case' });
  return { db, pool };
};

export type Db = ReturnType<typeof createDb>['db'];
