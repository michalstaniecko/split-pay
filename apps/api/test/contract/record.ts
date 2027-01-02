import { writeFile } from 'node:fs/promises';
import { it } from 'vitest';
import { createContractApp } from './contract-app';
import type { Exchange, ReleaseRecording } from './exchange';
import { playScenario } from './scenario';

/** Routes no installed store build depends on: the web is deployed together with the API, and the rest is not the app's. */
const NOT_USED_BY_STORE_BUILDS = [/ \/admin\//, / \/public\//, / \/webhooks\//, / \/og\//, / \/health$/, / \/version$/, /^GET \/groups\/:groupId\/entries$/];

interface Route {
  method: string;
  path: string;
}

const pattern = (path: string) => new RegExp(`^${path.replace(/:[^/]+/g, '[^/]+')}$`);
const isHit = (route: Route, exchanges: Exchange[]) =>
  exchanges.some(({ request }) => request.method === route.method && pattern(route.path).test(request.path.split('?')[0]!));

function routesNeverAsked(routes: Route[], exchanges: Exchange[]): string[] {
  const missed = routes
    .filter(({ method, path }) => method !== 'ALL' && !path.startsWith('/api/auth/'))
    .filter(({ method, path }) => !NOT_USED_BY_STORE_BUILDS.some((unused) => unused.test(`${method} ${path}`)))
    .filter((route) => !isHit(route, exchanges));
  return [...new Set(missed.map(({ method, path }) => `${method} ${path}`))];
}

it('records what a release sends and what the API answers', async () => {
  const { CONTRACT_VERSION: version, CONTRACT_COMMIT: commit, CONTRACT_OUTPUT: output } = process.env;
  if (!version || !commit || !output) throw new Error('Run it with scripts/record-contract.sh');
  const api = await createContractApp(version);
  const exchanges: Exchange[] = [];
  await playScenario({
    async send(request) {
      const response = await api.send(request);
      exchanges.push({ request, response });
      return response;
    },
    hasRoute: (path) => api.routes.some((route) => route.method !== 'ALL' && route.path === path),
  });
  const missed = routesNeverAsked(api.routes, exchanges);
  if (missed.length > 0) throw new Error(`The scenario never asks for:\n${missed.join('\n')}`);
  await writeFile(output, `${JSON.stringify({ version, commit, exchanges } satisfies ReleaseRecording, null, 2)}\n`);
});
