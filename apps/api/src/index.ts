import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { parseFeatureFlagsJson } from '@split-pay/shared';
import { startAdminActionRetentionJob } from './admin-action-retention';
import { createApp } from './app';
import { minSupportedFromEnv } from './app-config';
import { createAuth, devOtpSender } from './auth';
import { createDb } from './db/client';
import { migrateDatabase } from './db/migrate';
import { startSentry } from './error-reporting';
import { parseAdminEmails } from './middleware/require-admin';
import { deployedCommitFromEnv } from './version';
import { webAuthOriginsFromEnv } from './web-origins';
import { assertReviewAccountIsNotAdmin, reviewAccountFromEnv, type ReviewAccount } from './review-account';
import { otpSenderFromEnv } from './otp-email/sender-from-env';
import { signInLimitsFromEnv, type SignInLimits } from './sign-in-code-cap';
import { ovhReceiptReaderFromEnv } from './receipt-reading/ovh';
import { gitHubIssuesFromEnv } from './feedback/github-issues';
import { type ReadingLimits, readingLimitsFromEnv } from './receipt-reading/reading-limits';
import { startReadingRetentionJob } from './receipt-reading/reading-log';
import { type PremiumSales, revenueCatFromEnv } from './premium/revenuecat';
import { startCheckRetentionJob, startReceiptCheckJob } from './receipt-check/check-job';
import { ovhReceiptCheckerFromEnv } from './receipt-check/ovh';
import type { ReceiptChecker } from './receipt-check/receipt-checker';
import { startPushJob } from './push/dispatch';
import { expoPushSender, logPushSender } from './push/sender';
import { frankfurterRateSource } from './rates/source';
import { startRateJob } from './rates/sync';
import { startPhotoRetentionJob } from './storage/retention';
import { s3StorageFromEnv } from './storage/s3';

// Configuration errors stop the start with one line and no stack trace: they are not bugs.
function refuseToStart(message: string): never {
  console.error(`${message}, not starting`);
  process.exit(1);
}

const requireEnv = (name: string): string =>
  process.env[name] || refuseToStart(`[env] Missing environment variable ${name} (see apps/api/.env.example)`);

// Error reporting (#64): Sentry only when SENTRY_DSN is set; SENTRY_ENVIRONMENT=staging|production.
const errorReporter = startSentry(process.env);
// OTP emails (#32, ADR-0023): ZEPTOMAIL_TOKEN sends through ZeptoMail (EU). Unset = codes go to
// the log with a startup warning; in production (SENTRY_ENVIRONMENT=production) the start fails
// instead (#117). ZEPTOMAIL_API_URL (default https://api.zeptomail.eu) and EMAIL_FROM are optional.
let otpChoice: ReturnType<typeof otpSenderFromEnv>;
try {
  otpChoice = otpSenderFromEnv(process.env, devOtpSender);
} catch (error) {
  refuseToStart(`[otp] ${error instanceof Error ? error.message : String(error)}`);
}
const { otpSender, warning: otpWarning } = otpChoice;
if (otpWarning) console.warn(otpWarning);
// ADMIN_EMAILS: comma-separated emails of app-wide moderators (#27). They sign in with email OTP
// like everyone; no admin accounts or credentials. Unset = nobody can open the admin panel.
const adminEmails = parseAdminEmails(process.env.ADMIN_EMAILS);
// Store reviewer account (#120): REVIEW_ACCOUNT_EMAIL + REVIEW_ACCOUNT_OTP (6 digits), set on
// production only for store review. Both unset = off; only one set or a bad code stops the start.
// Its code is shared with store reviewers, so it must never be an admin (#163).
let reviewAccount: ReviewAccount | undefined;
try {
  reviewAccount = reviewAccountFromEnv(process.env);
  assertReviewAccountIsNotAdmin(reviewAccount, adminEmails);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
// SIGN_IN_LIMITS=off drops the per-IP and per-email limits on sign-in codes (ADR-0031), for
// internal testing before the store launch. Unset or `on` = limits apply; any other value stops the start.
let signInLimits: SignInLimits;
try {
  signInLimits = signInLimitsFromEnv(process.env);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
if (signInLimits === 'off') console.warn('[auth] SIGN_IN_LIMITS=off: sign-in codes have no per-IP or per-email limit');

const port = Number(process.env.PORT ?? 3000);
// Postgres ending connections (restart, pg_terminate_backend) must not kill the API (#187):
// the pool drops the broken connection and the error goes to Sentry as handled, tagged `db: connection`.
const { db, pool } = createDb(requireEnv('DATABASE_URL'), {
  onConnectionError: (error) => errorReporter?.captureDbConnection(error),
});
// Pending migrations before anything touches the database. `drizzle/` sits next to `src/`
// in the repo and next to `dist/` in the image. A failed migration stops the start.
try {
  await migrateDatabase(pool, fileURLToPath(new URL('../drizzle', import.meta.url)));
} catch (error) {
  console.error('[db] migration failed, not starting', error);
  process.exit(1);
}
// WEB_URL: origin of the web app (e.g. https://tabwick.app), used only by link previews
// (/og/:token); the first entry if it is a comma-separated list.
const webUrl = process.env.WEB_URL?.split(',')[0]?.trim() || undefined;
// WEB_AUTH_ORIGINS: browser origins allowed to sign in to the admin panel (ADR-0028, #169):
// Better Auth trusts them and they get credentialed CORS. Comma-separated; set but empty = no web
// sign-in. Unset = falls back to WEB_URL with a warning (migration). http: in production warns.
let webOrigins: string[];
try {
  const webAuth = webAuthOriginsFromEnv(process.env);
  webOrigins = webAuth.origins;
  for (const warning of webAuth.warnings) console.warn(warning);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
const auth = createAuth({
  db,
  otpSender,
  // Failed deliveries go to Sentry tagged `job: otp-email`; the error carries no email, code or token.
  onOtpError: (error) => errorReporter?.captureJob(error, 'otp-email'),
  baseURL: requireEnv('BETTER_AUTH_URL'),
  secret: requireEnv('BETTER_AUTH_SECRET'),
  webOrigins,
  adminEmails,
  signInLimits,
  ...(reviewAccount ? { reviewAccount } : {}),
});
// MIN_APP_VERSION_IOS / MIN_APP_VERSION_ANDROID (ADR-0033): older store builds get 426 and must
// update. Unset = no minimum; a value that is not MAJOR.MINOR.PATCH stops the start.
let minSupported: ReturnType<typeof minSupportedFromEnv>;
try {
  minSupported = minSupportedFromEnv(process.env);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
// FEATURE_FLAGS: JSON, e.g. {"ads":true}. Unknown or invalid flags fall back to off.
const flags = parseFeatureFlagsJson(process.env.FEATURE_FLAGS);
// Photo bucket (ADR-0006): S3_* variables; without them photo routes answer 503.
const storage = s3StorageFromEnv(process.env);
if (!storage) console.warn('[photos] S3_* not set: receipt photos and avatars are disabled');
// Receipt reading (ADR-0036): OVH_AI_ENDPOINTS_ACCESS_TOKEN turns it on; OVH_AI_RECEIPT_MODEL and
// OVH_AI_ENDPOINTS_URL are optional. Without the key the app offers only typing amounts by hand.
const receiptReader = ovhReceiptReaderFromEnv(process.env);
if (!receiptReader) console.warn('[receipt-reading] OVH_AI_ENDPOINTS_ACCESS_TOKEN not set: receipt reading is off');
// Receipt check (ADR-0038): on with the same key; RECEIPT_CHECK=off turns it off alone,
// OVH_AI_RECEIPT_CHECK_MODEL is optional. Without it nobody checks that a receipt photo shows a receipt.
let receiptChecker: ReceiptChecker | undefined;
try {
  receiptChecker = ovhReceiptCheckerFromEnv(process.env);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
if (!receiptChecker) console.warn('[receipt-check] no OVH_AI_ENDPOINTS_ACCESS_TOKEN or RECEIPT_CHECK=off: receipt photos are not checked');
// Feedback to GitHub Issues: GITHUB_ISSUES_TOKEN turns sending on, GITHUB_ISSUES_REPOSITORY is optional.
let issueTracker: ReturnType<typeof gitHubIssuesFromEnv>;
try {
  issueTracker = gitHubIssuesFromEnv(process.env);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
if (!issueTracker) console.warn('[feedback] GITHUB_ISSUES_TOKEN not set: feedback cannot be sent to GitHub');
// RECEIPT_READINGS_PER_ACCOUNT / RECEIPT_READINGS_TOTAL: readings allowed in 24 hours, so abuse can't
// run up the bill. Unset = the defaults; a value that is not a whole number stops the start.
let readingLimits: ReadingLimits;
try {
  readingLimits = readingLimitsFromEnv(process.env);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
// Premium (ADR-0037): REVENUECAT_SECRET_API_KEY + REVENUECAT_WEBHOOK_AUTHORIZATION sell it. Both unset = no
// premium, every feature is free; only one set stops the start.
let premiumSales: PremiumSales | undefined;
try {
  premiumSales = revenueCatFromEnv(process.env);
} catch (error) {
  refuseToStart(`[env] ${error instanceof Error ? error.message : String(error)}`);
}
if (!premiumSales) console.warn('[premium] REVENUECAT_* not set: premium features are free for everyone');
const app = createApp({
  auth,
  db,
  adminEmails,
  flags,
  webUrl,
  webOrigins,
  errorReporter,
  // SOURCE_COMMIT: set by Coolify in the container on each deploy (also Sentry's release).
  commit: deployedCommitFromEnv(process.env),
  minSupported,
  ...(storage ? { storage } : {}),
  ...(receiptReader ? { receiptReader } : {}),
  receiptCheck: storage !== undefined && receiptChecker !== undefined,
  ...(issueTracker ? { issueTracker } : {}),
  readingLimits,
  ...(premiumSales ? { premiumSales } : {}),
});
// Daily ECB rates (ADR-0014); FRANKFURTER_URL points at a self-hosted instance if set.
// Failed runs of background jobs go to Sentry too (tagged `job`), not only to the log.
const reportJob = (job: string) => (error: unknown) => errorReporter?.captureJob(error, job);
startRateJob({
  db,
  source: frankfurterRateSource({ baseUrl: process.env.FRANKFURTER_URL || undefined }),
  onError: reportJob('rates'),
});
// Push notifications (#24): PUSH_SENDER=expo sends through the Expo push service
// (EXPO_ACCESS_TOKEN required: enhanced push security is on); anything else logs them.
// Ticket and push receipt errors reach Sentry too (job `push`, one report per kind per run).
startPushJob({
  db,
  sender:
    process.env.PUSH_SENDER === 'expo'
      ? expoPushSender({ accessToken: process.env.EXPO_ACCESS_TOKEN || undefined })
      : logPushSender,
  onError: reportJob('push'),
});

// Daily: receipts of groups archived over a year ago, orphans, abandoned uploads.
if (storage) startPhotoRetentionJob({ db, storage, onError: reportJob('photo-retention') });
// Every few seconds: new receipt photos that don't show a receipt are reported to the admins (ADR-0038).
if (storage && receiptChecker) {
  startReceiptCheckJob({ db, storage, checker: receiptChecker, onError: reportJob('receipt-check') });
}
// Daily: receipt checks are deleted after 12 months.
startCheckRetentionJob({ db, onError: reportJob('receipt-check-retention') });
// Daily: admin action log entries older than 12 months (#180, ADR-0030).
startAdminActionRetentionJob({ db, onError: reportJob('admin-action-retention') });
// Daily: receipt readings lose their account after 30 days and are deleted after 12 months (ADR-0036).
startReadingRetentionJob({ db, onError: reportJob('receipt-reading-retention') });

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});
