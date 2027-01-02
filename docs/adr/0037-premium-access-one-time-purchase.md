# Premium access: one purchase, a 14-day trial, entitlements decide

Some features cost us money on every use, receipt reading first ([ADR-0036](./0036-receipt-reading-with-ovhcloud-ai-endpoints.md)). They are paid for once, for full access, and everyone can try them free for 14 days (owner decision). More such features will come.

- **One entitlement, `premium`**, on top of the grants from [ADR-0027](./0027-ads-via-admob-with-entitlements.md). A grant has a source: `purchase`, `admin` or `trial`, each with its own `expiresAt`, so a trial, a gift and a purchase coexist and refunding one leaves the others.
- **Features name the entitlement they need** (`PREMIUM_FEATURES` and `ENTITLEMENT_FOR` in `packages/shared/src/premium.ts`). Today all of them need `premium`, so one purchase opens them all, later ones too. A feature sold on its own would name another entitlement, with no change for those who already paid.
- **The API decides.** A premium route asks `mayUseFeature` and answers 402 `premium_required`. The app uses the same function with `/me` to show the premium screen instead, but never as the only check.
- **The trial starts when the user taps**, not at sign-up, so the 14 days are not used up before they find the feature. It is a grant with `source = 'trial'`; its primary key allows one per account. Starting it needs no payment method and nothing is charged afterwards.
- **RevenueCat tracks the purchases**, as planned in ADR-0027. The app only starts a purchase. The API asks RevenueCat what the user owns, after a purchase or restore (`POST /me/premium/sync`) and on every webhook (`POST /webhooks/revenuecat`), and makes the `purchase` grant match. Events only say whose purchases to check, so repeated or reordered events do no harm. When RevenueCat cannot be asked, access stays as it was.
- **The purchase belongs to the Tabwick account** (RevenueCat's customer is the user id), so it works on iOS and Android. Restoring it on another account moves it there.
- **Without RevenueCat's keys there is no premium**: the `premium` flag is off and every feature is free. That is the state for self-hosting, and for us until the store products are approved.
- **Premium also removes ads**, during the trial too.

## Considered Options

- **StoreKit 2 and Play Billing checked by our own API**: no third party with purchase data and no fee, but two receipt formats, two kinds of server notifications and refunds to maintain. RevenueCat sits behind the `PurchaseProvider` port, so this stays possible.
- **The trial as a $0 in-app purchase named "14-day Trial"**, as App Store guideline 3.1.1 describes: not chosen. It needs a store account to try a feature and has no Google Play counterpart. The premium screen gives what the guideline asks for before the trial: its length, what stops working and the price. If App Review insists, the trial can become a store product on iOS that the same grant comes from.
- **Trial from sign-up**: rejected, most people would never see it.
- **A subscription**: rejected by the owner.

## Consequences

- One-time revenue pays for readings that go on costing money. The daily limits of ADR-0036 apply to premium users too and cap the cost.
- Deleting the account and signing up again gives a new trial. Accepted: remembering deleted accounts for this would mean keeping personal data, and the limits cap the cost.
- Purchases in TestFlight and the store sandboxes count as purchases on whichever API they reach, which App Review needs.
- People without an account cannot have premium: its features run on the API. This keeps the rule of ADR-0027 that they always see ads.
- RevenueCat is a processor: it is in the privacy policy, and a data processing agreement is needed. It learns about a user only when they open the premium screen, and is told to forget them when the account is deleted.
