import { beforeEach, describe, expect, it, vi } from 'vitest';
import appJson from '../../app.json';

// The real client of the app, with the native pieces stubbed: an iOS build of
// the version in app.json, signed in, talking to a fake API.
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-constants', async () => ({ default: { expoConfig: (await import('../../app.json')).default.expo } }));
vi.mock('./auth-client', () => ({ authClient: { getCookie: async () => 'better-auth.session_token=abc' } }));
vi.mock('./api-url', () => ({ apiUrl: 'http://api.test' }));

const sent: Request[] = [];
let answer: { status: number; body: unknown };
vi.stubGlobal(
  'fetch',
  async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    sent.push(new Request(input, init));
    return Response.json(answer.body, { status: answer.status });
  },
);

/** The app's client and update state, fresh for each test. */
async function load() {
  vi.resetModules();
  const { api } = await import('./api');
  const { updateRequired } = await import('@/features/app-update/update-required');
  return { api, updateRequired };
}

describe('api (the app client)', () => {
  beforeEach(() => {
    sent.length = 0;
    answer = { status: 200, body: [] };
  });

  it("names this build's platform and app.json version on every request, next to the session", async () => {
    const { api } = await load();
    await api.groups.$get();

    const headers = sent[0]!.headers;
    expect(headers.get('x-app-platform')).toBe('ios');
    expect(headers.get('x-app-version')).toBe(appJson.expo.version);
    expect(headers.get('cookie')).toBe('better-auth.session_token=abc');
  });

  it('leaves the update state off for an ordinary answer', async () => {
    const { api, updateRequired } = await load();
    answer = { status: 401, body: { error: 'unauthorized' } };
    await api.groups.$get();

    expect(updateRequired.isRequired()).toBe(false);
  });

  it('switches to the update state on a 426 from any request', async () => {
    const { api, updateRequired } = await load();
    answer = { status: 426, body: { code: 'APP_UPDATE_REQUIRED' } };
    await api.groups[':groupId'].sync.$get({ param: { groupId: 'g1' }, query: {} });

    expect(updateRequired.isRequired()).toBe(true);
  });
});
