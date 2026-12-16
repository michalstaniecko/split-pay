import { defaultPushBurstOptions, groupPushBursts, type PushBurstOptions, pushMessageBody } from '@split-pay/shared';
import { asc, inArray } from 'drizzle-orm';
import type { Db } from '../db/client';
import { groups, pushQueue, pushTokens } from '../db/schema';
import type { PushData, PushErrorDetails, PushMessage, PushSender } from './sender';

type QueueRow = typeof pushQueue.$inferSelect;

/** Queue rows handled per run; the rest waits for the next one. */
const BATCH = 5000;

function message(burst: QueueRow[], to: string, locale: string, groupTitle: string): PushMessage {
  const newest = burst.at(-1)!;
  if (newest.kind === 'sync') {
    return { to, data: { type: 'sync', groupId: newest.groupId }, _contentAvailable: true, priority: 'normal' };
  }
  // Tapping opens the Conversation at the entry's bubble — unless it is gone.
  const scrollTo = newest.kind === 'entryCreated' || newest.kind === 'entryEdited' ? newest.entryId : null;
  const data: PushData = { type: 'notification', groupId: newest.groupId, ...(scrollTo ? { entryId: scrollTo } : {}) };
  const body = pushMessageBody(
    {
      kind: newest.kind,
      entryKind: newest.entryKind,
      count: burst.length,
      actorName: newest.actorName,
      entryTitle: newest.entryTitle,
      amount: newest.amount,
      currency: newest.currency,
      memberName: newest.memberName,
    },
    locale,
  );
  return { to, title: groupTitle, body, data, sound: 'default', _contentAvailable: true, priority: 'high' };
}

/** Expo recommends checking receipts ~15 min after sending. */
const RECEIPT_DELAY_MS = 15 * 60 * 1000;
/** Expo keeps receipts ~24 h; a ticket without a receipt by then is dropped. */
const RECEIPT_GIVE_UP_MS = 24 * 60 * 60 * 1000;

/** A ticket Expo accepted; its receipt (the APNs/FCM outcome) is checked later. */
export interface PendingReceipt {
  ticketId: string;
  /** The device token, to forget it on a `DeviceNotRegistered` receipt. Never reported. */
  token: string;
  /** Epoch ms: when the receipt is due to be checked. */
  checkAt: number;
  /** Epoch ms: when the message was sent. */
  sentAt: number;
}

/** Ticket or receipt errors of one kind in one run. */
export interface PushFailure {
  source: 'ticket' | 'receipt';
  /** Expo's error code, plus the APNs/FCM reason if any (`DeveloperError/BadDeviceToken`). */
  kind: string;
  count: number;
  /** Expo's message of the first one, push tokens masked. */
  message: string;
}

/** A failed delivery reported to Sentry (job `push`): one per error kind per run, no tokens or user ids. */
export class PushDeliveryError extends Error {
  override name = 'PushDeliveryError';
  /** Sentry fingerprint: one issue per source and kind, whatever the count. */
  readonly fingerprint: string[];
  constructor(failure: PushFailure) {
    super(
      `Expo push ${failure.source} error ${failure.kind} ×${failure.count}${failure.message ? `: ${failure.message}` : ''}`,
    );
    this.fingerprint = ['push', failure.source, failure.kind];
  }
}

const TOKEN = /Expo(?:nent)?PushToken\[[^\]]*\]/g;
const maskTokens = (text: string) => text.replace(TOKEN, 'ExponentPushToken[…]');

function failureKind(details: PushErrorDetails | undefined): string {
  const reason = details?.apns?.reason ?? details?.fcm?.reason;
  return `${details?.error ?? 'Unknown'}${reason ? `/${reason}` : ''}`;
}

/** Counts errors per kind (keeping the first message) for one report each. */
function failureCollector(source: PushFailure['source']) {
  const byKind = new Map<string, PushFailure>();
  return {
    add(details: PushErrorDetails | undefined, message: string | undefined) {
      const kind = failureKind(details);
      const known = byKind.get(kind);
      if (known) known.count++;
      else byKind.set(kind, { source, kind, count: 1, message: maskTokens(message ?? '') });
    },
    list: () => [...byKind.values()],
  };
}

/**
 * One run of the push job: groups queued pushes into bursts (shared
 * `groupPushBursts`), sends the bursts that are over to every device of
 * their recipient and removes them from the queue. Tokens Expo reports as
 * `DeviceNotRegistered` are forgotten; other ticket errors are returned as
 * `failures`, accepted tickets as `accepted` (for the receipt check).
 */
export async function dispatchPushes(
  db: Db,
  sender: PushSender,
  options: { now?: Date; bursts?: PushBurstOptions; receiptDelayMs?: number } = {},
): Promise<{ sent: number; accepted: PendingReceipt[]; failures: PushFailure[] }> {
  const now = options.now ?? new Date();
  const queued = await db.select().from(pushQueue).orderBy(asc(pushQueue.createdAt)).limit(BATCH);
  const ready = groupPushBursts(
    queued.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    now.toISOString(),
    options.bursts ?? defaultPushBurstOptions,
  ).map((burst) => burst.map((p) => ({ ...p, createdAt: new Date(p.createdAt) })));
  if (ready.length === 0) return { sent: 0, accepted: [], failures: [] };

  const recipientIds = [...new Set(ready.map((b) => b[0]!.recipientUserId))];
  const groupIds = [...new Set(ready.map((b) => b[0]!.groupId))];
  const [tokens, groupRows] = await Promise.all([
    db.select().from(pushTokens).where(inArray(pushTokens.userId, recipientIds)),
    db.select({ id: groups.id, name: groups.name, emoji: groups.emoji }).from(groups).where(inArray(groups.id, groupIds)),
  ]);
  const titles = new Map(groupRows.map((g) => [g.id, `${g.emoji} ${g.name}`]));

  const messages = ready.flatMap((burst) => {
    const first = burst[0]!;
    return tokens
      .filter((t) => t.userId === first.recipientUserId)
      .map((t) => message(burst, t.token, t.locale, titles.get(first.groupId) ?? ''));
  });
  const tickets = messages.length > 0 ? await sender.send(messages) : [];

  const gone: string[] = [];
  const accepted: PendingReceipt[] = [];
  const failures = failureCollector('ticket');
  const sentAt = now.getTime();
  const checkAt = sentAt + (options.receiptDelayMs ?? RECEIPT_DELAY_MS);
  messages.forEach((m, i) => {
    const ticket = tickets[i];
    if (!ticket) return;
    if (ticket.status === 'ok') {
      if (ticket.id) {
        accepted.push({ ticketId: ticket.id, token: m.to, sentAt, checkAt });
      }
    } else if (ticket.details?.error === 'DeviceNotRegistered') gone.push(m.to);
    else failures.add(ticket.details, ticket.message);
  });
  if (gone.length > 0) await db.delete(pushTokens).where(inArray(pushTokens.token, gone));
  await db.delete(pushQueue).where(inArray(pushQueue.id, ready.flat().map((p) => p.id)));
  return { sent: messages.length, accepted, failures: failures.list() };
}

/**
 * Fetches the receipts of the pending tickets that are due. `DeviceNotRegistered`
 * forgets the token; other errors are returned as `failures`. Tickets whose
 * receipt is not ready yet are checked again `retryMs` later, until Expo has
 * dropped them anyway. Returns the tickets still pending.
 */
export async function checkPushReceipts(
  db: Db,
  sender: PushSender,
  pending: readonly PendingReceipt[],
  options: { now?: Date; retryMs?: number } = {},
): Promise<{ pending: PendingReceipt[]; failures: PushFailure[] }> {
  const now = (options.now ?? new Date()).getTime();
  const due = pending.filter((p) => p.checkAt <= now);
  if (due.length === 0) return { pending: [...pending], failures: [] };

  const receipts = await sender.getReceipts(due.map((p) => p.ticketId));
  const failures = failureCollector('receipt');
  const gone: string[] = [];
  const resolved = new Set<string>();
  for (const p of due) {
    const receipt = receipts[p.ticketId];
    if (!receipt) {
      if (now - p.sentAt >= RECEIPT_GIVE_UP_MS) resolved.add(p.ticketId);
      continue;
    }
    resolved.add(p.ticketId);
    if (receipt.status === 'ok') continue;
    if (receipt.details?.error === 'DeviceNotRegistered') gone.push(p.token);
    else failures.add(receipt.details, receipt.message);
  }
  if (gone.length > 0) await db.delete(pushTokens).where(inArray(pushTokens.token, gone));
  const retryAt = now + (options.retryMs ?? RECEIPT_DELAY_MS);
  return {
    pending: pending
      .filter((p) => !resolved.has(p.ticketId))
      .map((p) => (p.checkAt <= now ? { ...p, checkAt: retryAt } : p)),
    failures: failures.list(),
  };
}

/** Pending receipts kept in memory at most; beyond that the oldest go unchecked. */
const MAX_PENDING_RECEIPTS = 10_000;

/**
 * One run of the push job with its state: checks the receipts that are due,
 * then sends what is ready. Accepted tickets wait in memory for their receipt
 * (no table: a restart loses them, which only skips those checks). Thrown
 * errors and ticket/receipt failures go to `onError` (Sentry, job `push`) and
 * the log; a failure of one step does not skip the other.
 */
export function createPushRun({
  db,
  sender,
  onError,
  receiptDelayMs = RECEIPT_DELAY_MS,
  maxPendingReceipts = MAX_PENDING_RECEIPTS,
  bursts,
}: {
  db: Db;
  sender: PushSender;
  onError?: ((error: unknown) => void) | undefined;
  receiptDelayMs?: number;
  maxPendingReceipts?: number;
  bursts?: PushBurstOptions;
}) {
  let pending: PendingReceipt[] = [];
  const report = (failures: PushFailure[]) => {
    for (const failure of failures) {
      const error = new PushDeliveryError(failure);
      console.error(`[push] ${error.message}`);
      onError?.(error);
    }
  };
  const run = async (now = new Date()) => {
    try {
      const checked = await checkPushReceipts(db, sender, pending, { now, retryMs: receiptDelayMs });
      pending = checked.pending;
      report(checked.failures);
    } catch (error) {
      console.error('[push] receipt check failed', error);
      onError?.(error);
    }
    try {
      const result = await dispatchPushes(db, sender, { now, receiptDelayMs, ...(bursts ? { bursts } : {}) });
      report(result.failures);
      pending.push(...result.accepted);
      const excess = pending.length - maxPendingReceipts;
      if (excess > 0) {
        pending.splice(0, excess);
        console.warn(`[push] ${excess} receipts dropped unchecked (over ${maxPendingReceipts} pending)`);
      }
    } catch (error) {
      console.error('[push] dispatch failed', error);
      onError?.(error);
    }
  };
  return Object.assign(run, { pendingReceipts: () => pending.length });
}

/**
 * Runs `createPushRun` every `intervalMs` (started by `index.ts` only). `onError` gets
 * the error of a failed run and every ticket/receipt failure (error reporting, #64).
 */
export function startPushJob({
  db,
  sender,
  intervalMs = 10_000,
  onError,
}: {
  db: Db;
  sender: PushSender;
  intervalMs?: number;
  onError?: (error: unknown) => void;
}) {
  const runOnce = createPushRun({ db, sender, onError });
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await runOnce();
    } finally {
      running = false;
    }
  };
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
