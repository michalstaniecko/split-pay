/**
 * Push delivery. The Expo push service (APNs + FCM behind it) sits behind
 * `PushSender` so tests use a fake and development logs instead of sending.
 */

/** What the app reads from a notification (tap → Conversation at the entry; silent → sync). */
export interface PushData {
  type: 'notification' | 'sync';
  groupId: string;
  /** The entry to scroll to and highlight (newest of a burst); absent for deletions, claims, nudges. */
  entryId?: string;
}

/** One message to one device, in the Expo push format. */
export interface PushMessage {
  to: string;
  data: PushData;
  /** Absent for a silent push. */
  title?: string;
  body?: string;
  sound?: 'default';
  /** iOS: wake the app in the background (silent pushes and syncing on visible ones). */
  _contentAvailable?: boolean;
  priority?: 'default' | 'normal' | 'high';
}

/**
 * Error details of a ticket or receipt: `error` is Expo's code (`DeviceNotRegistered`,
 * `InvalidCredentials`, `MessageTooBig`, `MessageRateExceeded`, `DeveloperError`…);
 * `apns`/`fcm` carry the provider's reason (e.g. `BadDeviceToken`).
 */
export interface PushErrorDetails {
  error?: string;
  apns?: { reason?: string; statusCode?: number };
  fcm?: { reason?: string; statusCode?: number };
}

/** Expo's per-message result ("push ticket"). `ok` means accepted by Expo, not delivered. */
export type PushTicket =
  | { status: 'ok'; id?: string }
  | { status: 'error'; message?: string; details?: PushErrorDetails };

/** Expo's delivery result for a ticket ("push receipt"): what APNs/FCM answered. */
export type PushReceipt = { status: 'ok' } | { status: 'error'; message?: string; details?: PushErrorDetails };

export interface PushSender {
  /** Sends the messages; returns one ticket per message, in order. */
  send(messages: readonly PushMessage[]): Promise<PushTicket[]>;
  /** Receipts by ticket id; ids whose receipt is not ready (or expired) are absent. */
  getReceipts(ids: readonly string[]): Promise<Record<string, PushReceipt>>;
}

/** Development sender: logs what would be sent. */
export const logPushSender: PushSender = {
  async send(messages) {
    for (const m of messages) {
      console.log(`[push] ${m.to} ${m.title ?? '(silent)'}: ${m.body ?? JSON.stringify(m.data)}`);
    }
    return messages.map(() => ({ status: 'ok' as const }));
  },
  async getReceipts() {
    return {};
  },
};

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_RECEIPTS_URL = 'https://exp.host/--/api/v2/push/getReceipts';
/** Expo accepts at most 100 messages per send request… */
const CHUNK = 100;
/** …and at most 1000 ids per receipts request. */
const RECEIPT_CHUNK = 1000;

/**
 * Sends through the Expo push service. `accessToken` is required when
 * "enhanced push security" is on in the Expo project (it is in production;
 * without it Expo answers 401); APNs/FCM credentials live in the Expo
 * project, not here.
 */
export function expoPushSender(options: { accessToken?: string | undefined; fetch?: typeof fetch } = {}): PushSender {
  const doFetch = options.fetch ?? fetch;
  const post = async (url: string, body: unknown) => {
    const res = await doFetch(url, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        ...(options.accessToken ? { authorization: `Bearer ${options.accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Expo push → ${res.status} ${await res.text()}`);
    return res.json() as Promise<unknown>;
  };
  return {
    async send(messages) {
      const tickets: PushTicket[] = [];
      for (let i = 0; i < messages.length; i += CHUNK) {
        const body = (await post(EXPO_PUSH_URL, messages.slice(i, i + CHUNK))) as { data: PushTicket[] };
        tickets.push(...body.data);
      }
      return tickets;
    },
    async getReceipts(ids) {
      const receipts: Record<string, PushReceipt> = {};
      for (let i = 0; i < ids.length; i += RECEIPT_CHUNK) {
        const body = (await post(EXPO_RECEIPTS_URL, { ids: ids.slice(i, i + RECEIPT_CHUNK) })) as {
          data?: Record<string, PushReceipt>;
        };
        Object.assign(receipts, body.data ?? {});
      }
      return receipts;
    },
  };
}
