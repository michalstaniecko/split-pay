import * as Sentry from '@sentry/node';
import { type ClientVersion, scrubErrorReport } from '@split-pay/shared';
import type { Context, ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';

/** Where a failed request came from. Route pattern, not the path: paths carry link tokens. */
export interface ErrorContext {
  method: string;
  route: string;
  userId?: string;
  /** The app build that sent the request (ADR-0033), tagged `app.platform` and `app.version`. */
  client?: ClientVersion;
}

/** Sends server errors somewhere (Sentry). */
export interface ErrorReporter {
  capture(error: unknown, context: ErrorContext): void;
  /** A failed run of a background job (`rates`, `push`, `photo-retention`), OTP email delivery (`otp-email`), receipt reading (`receipt-reading`), receipt check (`receipt-check`) or GitHub issue (`feedback-issue`). */
  captureJob(error: unknown, job: string): void;
  /** A pooled Postgres connection the server ended or that broke (#187); the API stays up. Tagged `db: connection`. */
  captureDbConnection(error: unknown): void;
}

/**
 * What the SDK may collect (Sentry v11 replaced `sendDefaultPii` with `dataCollection`,
 * whose defaults collect everything): no user info, cookies, bodies, query strings,
 * local variables or query data; only harmless request headers.
 */
const dataCollection: NonNullable<Sentry.NodeOptions['dataCollection']> = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: { allow: ['accept', 'content-length', 'content-type', 'user-agent'] }, response: false },
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
};

/**
 * Sentry options from the environment, or `null` when `SENTRY_DSN` is unset (Sentry off).
 * `SENTRY_ENVIRONMENT`: `staging` / `production`. No PII (#64): the SDK collects nothing
 * personal (`dataCollection`) and every event still goes through the shared scrubber.
 */
export function sentryOptionsFromEnv(env: Record<string, string | undefined>): Sentry.NodeOptions | null {
  if (!env.SENTRY_DSN) return null;
  return {
    dsn: env.SENTRY_DSN,
    ...(env.SENTRY_ENVIRONMENT ? { environment: env.SENTRY_ENVIRONMENT } : {}),
    dataCollection,
    beforeSend: (event) => scrubErrorReport(event),
    beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === 'console' ? null : breadcrumb),
  };
}

/**
 * Starts Sentry when `SENTRY_DSN` is set and returns a reporter for request errors;
 * `null` when off. Unhandled exceptions and rejections are captured by Sentry's
 * default integrations. `overrides` is for tests (e.g. a capturing transport).
 */
export function startSentry(
  env: Record<string, string | undefined>,
  overrides: Partial<Sentry.NodeOptions> = {},
): ErrorReporter | null {
  const options = sentryOptionsFromEnv(env);
  if (!options) return null;
  Sentry.init({ ...options, ...overrides });
  return {
    capture(error, { method, route, userId, client }) {
      Sentry.withScope((scope) => {
        scope.setTags({ method, route });
        if (client?.kind === 'app') scope.setTags({ 'app.platform': client.platform, 'app.version': client.version });
        if (userId) scope.setUser({ id: userId });
        Sentry.captureException(error);
      });
    },
    captureJob(error, job) {
      Sentry.withScope((scope) => {
        scope.setTag('job', job);
        // Errors may bring their own grouping (e.g. one issue per push error kind, whatever the count).
        const fingerprint = (error as { fingerprint?: unknown } | null)?.fingerprint;
        if (Array.isArray(fingerprint)) scope.setFingerprint(fingerprint.map(String));
        Sentry.captureException(error);
      });
    },
    captureDbConnection(error) {
      Sentry.withScope((scope) => {
        scope.setTag('db', 'connection');
        Sentry.captureException(error);
      });
    },
  };
}

/**
 * Hono `onError`: reports unhandled errors and 5xx `HTTPException`s, then answers like
 * Hono's default handler (the exception's response, or a plain 500).
 */
export const reportServerErrors =
  (reporter: ErrorReporter | null | undefined): ErrorHandler =>
  (error, c: Context) => {
    const status = error instanceof HTTPException ? error.status : 500;
    if (status >= 500) {
      console.error(error);
      const user = c.get('user') as { id?: string } | undefined;
      const client = c.get('clientVersion') as ClientVersion | undefined;
      reporter?.capture(error, {
        method: c.req.method,
        route: c.req.routePath,
        ...(user?.id ? { userId: user.id } : {}),
        ...(client ? { client } : {}),
      });
    }
    return error instanceof HTTPException ? error.getResponse() : c.text('Internal Server Error', 500);
  };
