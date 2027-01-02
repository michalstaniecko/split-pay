# Ads via AdMob, gated by a build switch, a remote flag and entitlements

The native app (iOS and Android) shows Google AdMob ads. An ad shows only when all three gates allow it:

1. **Build switch**: the build was made with `EXPO_PUBLIC_ADS_ENABLED=true`. Without it, `app.config.ts` does not add the `react-native-google-mobile-ads` config plugin and autolinking excludes the package, so the AdMob SDK is not linked into the binary and no consent form is ever shown. JS reaches the module only through one lazy `require` behind the switch.
2. **Remote flag**: the existing `ads` feature flag (`GET /flags`, `FEATURE_FLAGS` on the API) is on. It is a kill switch that hides ads without a new build.
3. **Viewer**: the person is not an **ad-free user**. People using the app without an account (local groups, [ADR-0021](./0021-local-groups-without-an-account.md)) always see ads. A User sees none while holding the `ad_free` **entitlement**. While `/me` has never answered for a User (first launch offline), no ad is shown; after that the last known entitlements are remembered on the device, so an ad-free user never sees an ad flash by.

The decision is one pure function in `packages/shared`, used by mobile.

**Entitlements** live in a side table, `user_entitlements(userId, entitlement, source, grantedBy, grantedAt, expiresAt)`, with a primary key of `(userId, entitlement, source)`, following the `account_blocks` precedent. They are not a column on Better Auth's `user` table. `source` is `admin` now, and `purchase` is reserved for paid ad removal. An admin grant and a later purchase coexist, and revoking one leaves the other. Resolution (`activeEntitlements`, which ignores expired rows) is a pure function in `packages/shared`. `GET /me` exposes `entitlements: Entitlement[]` (e.g. `["ad_free"]`), so future entitlements need no change to the API shape. The API supports an optional `expiresAt` on admin grants, but the admin panel only grants permanently (owner decision).

**Consent** uses Google UMP. It is gathered only for people the decision would show ads to, so ad-free users and ads-off builds never see a form. It runs after the first render and never blocks startup. After a failure it is retried on the next foreground and launch, with the cached result used meanwhile. Ads are requested only when UMP's `canRequestAds` is true. On iOS, App Tracking Transparency is handled by the UMP IDFA explainer message configured in AdMob, with no extra dependency (owner decision). The "Ustawienia prywatności reklam" entry appears only when UMP requires it: in the Profile for Users, and for people without an account in Settings, opened from a gear in the inbox header that is always shown to them (owner decision on #137, replacing an earlier link at the bottom of the inbox list).

**Phase 1** is one anchored adaptive banner on the inbox, and nothing else (owner decision). There are no interstitials, rewarded or native ads (owner decision), and no ads on the web (the group preview): the web gets no-op `.web.ts(x)` stubs. The banner slot stays collapsed until `onAdLoaded` and stays hidden after an error, retrying with backoff, so the layout never shows an empty placeholder.

**Ad unit IDs** come from env and are never committed. Google's test IDs are used unless every production ID is set explicitly. `__DEV__` never picks the IDs. The publisher ID is public by design and is committed only in the website's `app-ads.txt`.

The library is `react-native-google-mobile-ads` v17.x. It requires the New Architecture, iOS 15.1+ and Android minSdk 24. Its `androidSdk: "nextgen"` option becomes the default in v18; we stay on the current default for now and revisit it on that upgrade.

## Future: paid ad removal

Premium access ([ADR-0037](./0037-premium-access-one-time-purchase.md)) now also removes ads, and its purchases work as described here, except that the webhook re-reads the customer from RevenueCat instead of applying each event. Ad removal sold on its own, and for people without an account, is still only this design note.

- **Purchase source.** Purchases go through RevenueCat (or StoreKit/Play Billing directly). A RevenueCat webhook (`POST /webhooks/revenuecat`, signed) upserts a `user_entitlements` row with `source = 'purchase'`, `grantedBy = 'revenuecat:<transaction id>'` and `expiresAt` for subscriptions (null for a lifetime purchase). Cancellation and expiry events delete the row or update `expiresAt`. RevenueCat's `app_user_id` is the User id. `activeEntitlements`, `/me` and the mobile decision stay unchanged.
- **Without an account.** There is no API identity, so the entitlement has to come from the store receipt on the device. RevenueCat anonymous IDs plus "Restore purchases" would give a local entitlement that the mobile decision would take as an extra input: the `without-account` viewer gains an optional local `entitlements` list. This would change the current rule that people without an account always see ads, so it needs an owner decision and an amendment to this ADR when it is built. On sign-in, RevenueCat aliasing moves the purchase to the User, and the webhook writes the row.
- **Store rules.** Removing ads is digital content, so it has to use IAP (App Store 3.1.1 / Play Billing). An admin grant is not a sale and is fine.

## Considered Options

- **A boolean `user.adFree` column**: rejected. It means hand-editing Better Auth's schema, and it leaves no room for a purchase source or an expiry date.
- **`__DEV__`-based test IDs**: rejected. Preview and test builds are release builds, so they would serve real ads (and risk invalid traffic on the AdMob account).
- **Google's `@google/mobile-ads` 0.1.0**: rejected for now. It is not on npm and has no Expo support.
- **Gating only by the remote flag**: rejected. The SDK would still ship in every build, along with the `AD_ID` permission and the "contains ads / uses advertising ID" store declarations it forces, and the Android SDK crashes at startup when the manifest has no `APPLICATION_ID`.
- **Interstitials in phase 1**: rejected. They interrupt short sessions; if ever wanted, at most one per N minutes after a natural break, never during data entry, in a separate issue.
- **`expo-tracking-transparency` for ATT, or no IDFA at all**: rejected. The UMP IDFA explainer covers ATT without another dependency, and dropping IDFA would serve only non-personalised ads.

## Consequences

- An ads-off build (`EXPO_PUBLIC_ADS_ENABLED` unset) contains no AdMob SDK, shows no consent form and behaves as before. Shipping ads therefore needs a new build, but turning them off does not.
- Store declarations ("contains ads", advertising ID), the privacy policy (EN/PL) and `app-ads.txt` must be updated before an ads-enabled build ships.
- The "Free, no ads" line in SPEC and the AdMob sentence in [ADR-0011](./0011-github-sponsors-outside-the-app.md) are superseded; the GitHub Sponsors decision stands.
- Admins can grant and revoke ad-free for a User in the admin panel. Grants there are permanent; an expiry date is API-only until the panel needs it.
- Builds stay local ([ADR-0015](./0015-local-mobile-builds-linux-only-ci.md)); real AdMob app and unit IDs live only in `apps/mobile/.env.production.local`.
