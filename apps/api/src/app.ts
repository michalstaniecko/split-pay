import { zValidator } from '@hono/zod-validator';
import { AccountDeletion, type AppConfig, activeEntitlements, defaultFeatureFlags, type FeatureFlags, type MinSupported, premiumStatus } from '@split-pay/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createMiddleware } from 'hono/factory';
import { logger } from 'hono/logger';
import { everyVersionSupported, noticesFor } from './app-config';
import type { Auth } from './auth';
import type { Db } from './db/client';
import { entitlementGrantsOf } from './entitlements';
import { type ErrorReporter, reportServerErrors } from './error-reporting';
import { createRequireSupportedVersion, readClientVersion } from './middleware/client-version';
import { noStore } from './middleware/no-store';
import { createRequireAdmin, isAdminEmail } from './middleware/require-admin';
import { createRequireTrustedOrigin } from './middleware/require-trusted-origin';
import { type AuthEnv, createRequireUser } from './middleware/require-user';
import { deleteAccount } from './routes/account';
import { activityRoutes } from './routes/activity';
import { adminAiUsageRoutes } from './routes/admin-ai-usage';
import { adminNoticeRoutes } from './routes/admin-notices';
import { adminPremiumRoutes } from './routes/admin-premium';
import { adminFeedbackRoutes, feedbackRoutes } from './routes/feedback';
import { adminRoutes, reportRoutes } from './routes/moderation';
import { linksRoutes } from './routes/group-links';
import { groupsRoutes } from './routes/groups';
import { myNotificationSettingsRoutes, myPushTokenRoutes } from './routes/notifications';
import { openGraphRoutes } from './routes/open-graph';
import { myPayoutDetailsRoutes } from './routes/payout-details';
import { myAvatarRoutes } from './routes/photos';
import { peopleRoutes } from './routes/people';
import { myPremiumRoutes } from './routes/premium';
import { publicViewRoutes } from './routes/public-view';
import { quickBillsRoutes } from './routes/quick-bills';
import { ratesRoutes } from './routes/rates';
import { revenueCatWebhookRoutes } from './routes/revenuecat-webhook';
import type { PremiumSales } from './premium/revenuecat';
import type { IssueTracker } from './feedback/issue-tracker';
import { defaultReadingLimits, type ReadingLimits } from './receipt-reading/reading-limits';
import type { ReceiptReader } from './receipt-reading/receipt-reader';
import type { ObjectStorage } from './storage/object-storage';

export interface AppDeps {
  auth: Auth;
  db: Db;
  /** Admin emails (`ADMIN_EMAILS`, lowercase): app-wide moderators (#27); none when omitted. */
  adminEmails?: readonly string[];
  /** Feature flags served to the apps; defaults (all off) when omitted. */
  flags?: FeatureFlags;
  /** Photo bucket (ADR-0006); photo routes answer 503 when omitted. */
  storage?: ObjectStorage;
  /** Reads receipt lines (ADR-0036); off when omitted, and `receiptReading` in `/flags` says so. */
  receiptReader?: ReceiptReader;
  /**
   * Whether `startReceiptCheckJob` checks new receipt photos (ADR-0038); off when omitted, and
   * `receiptCheck` in `/flags` says so.
   */
  receiptCheck?: boolean;
  /** Where admins send approved feedback; they can only read and dismiss it when omitted. */
  issueTracker?: IssueTracker;
  /** Daily limits of receipt readings; `defaultReadingLimits` when omitted. */
  readingLimits?: ReadingLimits;
  /** Selling premium (ADR-0037). When omitted there is no premium: every feature is free, and `premium` in `/flags` says so. */
  premiumSales?: PremiumSales;
  /** Origin of the web app (`WEB_URL`), where link previews send people; unset until the domain exists. */
  webUrl?: string | undefined;
  /**
   * Browser origins of the web app (from `WEB_AUTH_ORIGINS`, #169) allowed to use the admin panel with a
   * session cookie (ADR-0028): credentialed CORS on auth and `/admin`, read-only on `/me` (#196). None when omitted.
   */
  webOrigins?: readonly string[];
  /** Error reporting (Sentry, #64): unhandled errors and 5xx are captured; off when omitted. */
  errorReporter?: ErrorReporter | null;
  /** Git commit this build was made from (`SOURCE_COMMIT`), served by `/version`; `null` when unknown. */
  commit?: string | null;
  /** The oldest app version per store platform (`MIN_APP_VERSION_*`, ADR-0033); every version when omitted. */
  minSupported?: MinSupported;
}

/**
 * Builds the HTTP app. IO (env, pools, OTP delivery) is injected so tests can
 * run it against the test database with a capturing OTP sender.
 * Keep routes chained in one expression (or `.route()` chained sub-apps) —
 * the typed client (`hc`) infers its types from this chain.
 */
export const createApp = ({
  auth,
  db,
  adminEmails = [],
  flags = defaultFeatureFlags,
  storage,
  receiptReader,
  receiptCheck = false,
  issueTracker,
  readingLimits = defaultReadingLimits,
  premiumSales,
  webUrl,
  webOrigins = [],
  errorReporter,
  commit = null,
  minSupported = everyVersionSupported,
}: AppDeps) => {
  // A blocked session (#48) passes only where `blocked-session.ts` allows.
  const requireUser = createRequireUser(auth, db);
  const requireAdmin = createRequireAdmin(adminEmails);
  const canReadReceipts = storage !== undefined && receiptReader !== undefined;
  const servedFlags: FeatureFlags = { ...flags, receiptReading: canReadReceipts, receiptCheck, premium: premiumSales !== undefined };
  const onPurchaseError = (error: unknown) => errorReporter?.captureJob(error, 'premium');
  // The admin panel on the web (ADR-0028): only the web origins, with the session cookie.
  const webCorsFor = (allowMethods: string[]) =>
    cors({
      origin: (origin) => (webOrigins.includes(origin) ? origin : null),
      credentials: true,
      allowMethods,
      allowHeaders: ['content-type', 'accept-language'],
      maxAge: 600,
    });
  const webCors = webCorsFor(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);
  /**
   * `/me` for the web is read-only (#196): the panel only reads `isAdmin`, so a script on the
   * web origin must not get to `DELETE /me`. Hono's `cors` answers any preflight whatever
   * method it asks for, so writes — and preflights for them — skip CORS altogether.
   */
  const readOnlyMethods = ['GET', 'HEAD'];
  const webCorsForReads = webCorsFor([...readOnlyMethods, 'OPTIONS']);
  const webCorsReadOnly = createMiddleware((c, next) => {
    const method = c.req.method === 'OPTIONS' ? c.req.header('access-control-request-method') : c.req.method;
    return method && readOnlyMethods.includes(method.toUpperCase()) ? webCorsForReads(c, next) : next();
  });
  const requireTrustedOrigin = createRequireTrustedOrigin(webOrigins);
  /**
   * CSRF guard on every mutating request (#162), except Better Auth's own routes:
   * Better Auth checks `Origin` itself against its `trustedOrigins` (`auth.ts`), a
   * longer list (the `tabwick://` scheme, `exp://` in development) that this guard
   * would wrongly reject. RevenueCat's webhook (ADR-0037) needs no exemption: it sends no
   * `Origin`, and it is authenticated by its own secret, never by a cookie.
   */
  const requireTrustedOriginOutsideAuth = createMiddleware((c, next) =>
    c.req.path.startsWith('/api/auth/') ? next() : requireTrustedOrigin(c, next),
  );

  const app =
    new Hono<AuthEnv>()
      .use(logger())
      .use(noStore)
      .use(readClientVersion)
      .use(createRequireSupportedVersion(minSupported))
      .use('/api/auth/*', webCors)
      .use('/me', webCorsReadOnly)
      .use('/admin/*', webCors)
      .use(requireTrustedOriginOutsideAuth)
      .on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw))
      .get('/health', (c) => c.json({ status: 'ok' as const }))
      /** The deployed commit. Public: release scripts check that production has the API a build needs. */
      .get('/version', (c) => c.json({ commit }))
      /** Feature flags. Public: the app reads them before and without signing in. */
      .get('/flags', (c) => c.json<FeatureFlags>(servedFlags))
      /** What the app checks on start, with the notices for the calling build (ADR-0033). Public and open to every version, like `/flags`. */
      .get('/app-config', async (c) =>
        c.json<AppConfig>({ minSupported, notices: await noticesFor(db, c.get('clientVersion'), new Date()) }),
      )
      /**
       * The signed-in user. `blocked`: the app shows only "Konto zablokowane" (#48).
       * `entitlements`: the active ones, e.g. `ad_free` (#131).
       * `premium`: why I have premium access, until when, and whether the trial is left (ADR-0037).
       */
      .get('/me', requireUser, async (c) => {
        const user = c.get('user');
        const now = new Date();
        const grants = await entitlementGrantsOf(db, user.id);
        return c.json({
          id: user.id,
          email: user.email,
          name: user.name,
          isAdmin: isAdminEmail(adminEmails, user.email),
          blocked: c.get('blocked'),
          entitlements: activeEntitlements(grants, now),
          premium: premiumStatus(grants, now),
        });
      })
      /**
       * Account deletion (ADR-0010, ADR-0019): personal data goes, the user's
       * members stay without an account — with their last name unless `removeName`.
       */
      .delete('/me', requireUser, zValidator('json', AccountDeletion), async (c) => {
        const { id } = c.get('user');
        await deleteAccount(db, c.get('user'), c.req.valid('json'), storage);
        await premiumSales?.provider.forget(id).catch(onPurchaseError);
        return c.json({ deleted: true as const });
      })
      /** My payout details (Profile). */
      .route('/me/payout-details', myPayoutDetailsRoutes({ db, requireUser }))
      /** My premium access: the free trial and checking a purchase (ADR-0037). */
      .route('/me/premium', myPremiumRoutes({ db, requireUser, provider: premiumSales?.provider, onPurchaseError }))
      .route('/webhooks/revenuecat', revenueCatWebhookRoutes({ db, sales: premiumSales, onError: onPurchaseError }))
      /** My avatar (Profile): upload, set, remove. */
      .route('/me/avatar', myAvatarRoutes({ db, requireUser, storage }))
      /** Push notifications (#24): this device's token and the global switch. */
      .route('/me/push-tokens', myPushTokenRoutes({ db, requireUser }))
      .route('/me/notifications', myNotificationSettingsRoutes({ db, requireUser }))
      .route(
        '/groups',
        groupsRoutes({
          db,
          requireUser,
          storage,
          receiptReader,
          readingLimits,
          flags: servedFlags,
          receiptCheck,
          onReadingError: (error) => errorReporter?.captureJob(error, 'receipt-reading'),
        }),
      )
      /** Activity: changes from all my groups, newest first (#21). */
      .route('/activity', activityRoutes({ db, requireUser }))
      /** People I share groups with and the balance with each across them (ADR-0035). */
      .route('/people', peopleRoutes({ db, requireUser, storage }))
      /** Quick bill: group + members without an account + its expense in one step. */
      .route('/quick-bills', quickBillsRoutes({ db, requireUser }))
      /** Opening a group link in the app: preview + join. */
      .route('/links', linksRoutes({ db, requireUser }))
      /** The view-only web for a group link (no session) and its link previews. */
      .route('/public/links', publicViewRoutes({ db }))
      .route('/og', openGraphRoutes({ db, webUrl }))
      /** Content reporting and the admin panel (#27). */
      .route('/reports', reportRoutes({ db, requireUser }))
      /** Feedback about the app, and sending it on to GitHub Issues. */
      .route('/feedback', feedbackRoutes({ db, requireUser }))
      .route(
        '/admin/feedback',
        adminFeedbackRoutes({
          db,
          requireUser,
          requireAdmin,
          issueTracker,
          onIssueError: (error) => errorReporter?.captureJob(error, 'feedback-issue'),
        }),
      )
      .route(
        '/admin/ai-usage',
        adminAiUsageRoutes({ db, requireUser, requireAdmin, enabled: canReadReceipts, limits: readingLimits, receiptCheck }),
      )
      .route('/admin/premium', adminPremiumRoutes({ db, requireUser, requireAdmin }))
      .route('/admin/notices', adminNoticeRoutes({ db, requireUser, requireAdmin }))
      .route('/admin', adminRoutes({ db, requireUser, requireAdmin, adminEmails, storage }))
      /** ECB exchange rates for a date (ADR-0014). */
      .route('/rates', ratesRoutes({ db, requireUser }));
  app.onError(reportServerErrors(errorReporter));
  return app;
};

export type AppType = ReturnType<typeof createApp>;
