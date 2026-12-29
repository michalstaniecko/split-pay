import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type * as Shared from '@split-pay/shared';
import { createContractApp } from './contract-app';
import type { ReadAs, ReleaseRecording } from './exchange';
import { createContractComparison } from './same-contract';

type ReleasedSchemas = Pick<typeof Shared, 'Entry' | 'AppConfig' | 'RateTable'>;

const RELEASED = new URL('./released/', import.meta.url);
const releases = readdirSync(RELEASED, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);

const recordingOf = (version: string) =>
  JSON.parse(readFileSync(new URL(`${version}/exchanges.json`, RELEASED), 'utf8')) as ReleaseRecording;
const schemasOf = async (version: string) =>
  (await import(new URL(`${version}/schemas.mjs`, RELEASED).href)) as ReleasedSchemas;

/** Reads a response the way that release does; throws when the release could not. */
function readWith({ Entry, AppConfig, RateTable }: ReleasedSchemas, readAs: ReadAs, body: unknown): void {
  const readChanges = (changes: { kind: string; before: unknown; after: unknown }[]) => {
    for (const { kind, before, after } of changes) {
      if (!kind.startsWith('entry.')) continue;
      if (before !== null) Entry.parse(before);
      Entry.parse(after);
    }
  };
  switch (readAs) {
    case 'entry':
      Entry.parse(body);
      return;
    case 'entryConflict':
      Entry.parse((body as { entry: unknown }).entry);
      return;
    case 'groupDelta':
      for (const entry of (body as { entries: unknown[] }).entries) Entry.parse(entry);
      return;
    case 'changes':
      readChanges(Array.isArray(body) ? body : (body as { items: Parameters<typeof readChanges>[0] }).items);
      return;
    case 'appConfig':
      AppConfig.parse(body);
      return;
    case 'rateTable':
      RateTable.parse(body);
  }
}

describe.each(releases)('app %s on the current API (ADR-0033)', (version) => {
  it('gets the answers it was built for', async () => {
    const { exchanges } = recordingOf(version);
    const schemas = await schemasOf(version);
    const api = await createContractApp(version);
    const { compare, asSentToday } = createContractComparison();

    for (const { request, response } of exchanges) {
      const step = `${request.method} ${request.path} as ${request.as ?? 'signed out'}`;
      const today = await api.send(asSentToday(request));
      expect(today.status, `${step}: ${JSON.stringify(today.body)}`).toBe(response.status);
      expect(compare(response.body, today.body), step).toEqual([]);
      if (request.readAs) expect(() => readWith(schemas, request.readAs!, today.body), step).not.toThrow();
    }
  });
});
