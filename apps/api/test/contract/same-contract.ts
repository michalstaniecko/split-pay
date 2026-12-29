const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;
/** Text the server makes up anew each time, by field. */
const GENERATED_FIELDS = new Set(['token', 'url', 'nextCursor']);

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

function typeName(value: unknown): string {
  if (value === null) return 'null';
  return Array.isArray(value) ? 'array' : typeof value;
}

/**
 * Compares today's answers with the recorded ones. The API may add fields
 * (ADR-0033); everything recorded must still be there, with the same value.
 * Ids and tokens the server generates differ on every run: each recorded one
 * is paired with today's, and must then stand for the same thing everywhere.
 */
export function createContractComparison() {
  const todaysValueOf = new Map<string, string>();

  function compareGenerated(recorded: string, current: string, at: string): string[] {
    const paired = todaysValueOf.get(recorded);
    if (paired === undefined) todaysValueOf.set(recorded, current);
    return paired === undefined || paired === current ? [] : [`${at}: is ${current}, expected ${paired}`];
  }

  function compareText(recorded: string, current: string, at: string, field: string): string[] {
    if (DATE_TIME.test(recorded) && DATE_TIME.test(current)) {
      if (!todaysValueOf.has(recorded)) todaysValueOf.set(recorded, current);
      return [];
    }
    if (GENERATED_FIELDS.has(field) || (UUID.test(recorded) && UUID.test(current))) {
      return compareGenerated(recorded, current, at);
    }
    return recorded === current ? [] : [`${at}: was ${JSON.stringify(recorded)}, is ${JSON.stringify(current)}`];
  }

  function compare(recorded: unknown, current: unknown, at = 'body', field = ''): string[] {
    if (typeName(recorded) !== typeName(current)) return [`${at}: was ${typeName(recorded)}, is ${typeName(current)}`];
    if (Array.isArray(recorded)) {
      const today = current as unknown[];
      if (recorded.length !== today.length) return [`${at}: had ${recorded.length} items, has ${today.length}`];
      return recorded.flatMap((item, index) => compare(item, today[index], `${at}[${index}]`));
    }
    if (isObject(recorded)) {
      const today = current as Json;
      return Object.entries(recorded).flatMap(([recordedKey, value]) => {
        const key = todaysValueOf.get(recordedKey) ?? recordedKey;
        return key in today ? compare(value, today[key], `${at}.${key}`, key) : [`${at}.${key}: is gone`];
      });
    }
    if (typeof recorded === 'string') return compareText(recorded, current as string, at, field);
    return recorded === current ? [] : [`${at}: was ${String(recorded)}, is ${String(current)}`];
  }

  /** A recorded request with today's ids and tokens in place of the recorded ones. */
  function asSentToday<T>(request: T): T {
    let text = JSON.stringify(request);
    for (const [recorded, current] of todaysValueOf) {
      text = text.replaceAll(recorded, current).replaceAll(encodeURIComponent(recorded), encodeURIComponent(current));
    }
    return JSON.parse(text) as T;
  }

  return { compare, asSentToday };
}
