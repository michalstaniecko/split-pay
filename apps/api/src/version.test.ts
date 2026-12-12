import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { deployedCommitFromEnv } from './version';

const sha = 'f3081fc0a1b2c3d4e5f60718293a4b5c6d7e8f90';

describe('GET /version', () => {
  it('returns the deployed commit without signing in', async () => {
    const { app } = createTestApp({ commit: sha });
    const res = await app.request('/version');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ commit: sha });
  });

  it('returns null when the commit is unknown', async () => {
    const { app } = createTestApp();
    const res = await app.request('/version');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ commit: null });
  });
});

describe('deployedCommitFromEnv', () => {
  it('reads SOURCE_COMMIT', () => {
    expect(deployedCommitFromEnv({ SOURCE_COMMIT: sha })).toBe(sha);
    expect(deployedCommitFromEnv({ SOURCE_COMMIT: ` ${sha.toUpperCase()}\n` })).toBe(sha);
    expect(deployedCommitFromEnv({ SOURCE_COMMIT: 'f3081fc' })).toBe('f3081fc');
  });

  it('is null when SOURCE_COMMIT is missing or not a SHA', () => {
    expect(deployedCommitFromEnv({})).toBeNull();
    expect(deployedCommitFromEnv({ SOURCE_COMMIT: '' })).toBeNull();
    expect(deployedCommitFromEnv({ SOURCE_COMMIT: 'unknown' })).toBeNull();
    expect(deployedCommitFromEnv({ SOURCE_COMMIT: 'SOURCE_COMMIT' })).toBeNull();
  });
});
