# Older app versions: version headers, a minimum version and in-app notices

Once the app is in the stores, several versions talk to one API. People update late, and the offline outbox ([ADR-0005](./0005-offline-outbox-and-delta-sync.md)) can send a request that an old version built days after the API changed. The web export is deployed together with the API, so the version skew is an iOS and Android problem.

Four things ship in 1.0.0, because none of them can be added to a build that is already installed:

1. the app names its version on every request;
2. the API can refuse a version that is too old, and the app shows a blocking update screen;
3. the app survives data it does not know;
4. the app shows notices that the API defines, targeted by version.

The API side of each one can change after release. Only the app side is frozen in every build.

## The app names its version

Every request carries `X-App-Version` (the semver `version` from `app.json`) and `X-App-Platform` (`ios`, `android` or `web`), set where the client is built (`apps/mobile/src/lib/api.ts`). API middleware parses the headers once into a `ClientVersion`, tags Sentry events with it and puts it on the request context. A request without the headers (the web export, scripts, tests) counts as the current version. A change that has to reach one build and not another gets its own version number. The build number is never used for targeting.

## Minimum supported version

`GET /app-config` is public, like `/flags`, because the app reads it before sign-in and without an account ([ADR-0021](./0021-local-groups-without-an-account.md)). It returns:

```ts
{ minSupported: { ios: string; android: string }; notices: AppNotice[] }
```

`minSupported` comes from the API's environment (`MIN_APP_VERSION_IOS`, `MIN_APP_VERSION_ANDROID`). Raising it is a deliberate and rare step, so a config change and restart is enough. Every other route answers a request from a version below the minimum with `426 {"code":"APP_UPDATE_REQUIRED"}`. `/app-config`, `/flags` and `/version` are exempt.

The app checks `minSupported` on start and treats a 426 from any request the same way. It shows a blocking screen with a button to its store page. The outbox stays on the device and is sent after the update.

## Unknown data

API responses are typed but not checked at run time. `parseResponse` only decodes JSON. So an entry whose `kind`, split `mode` or `category` this build does not know reaches the screens as if it were valid. The app parses entries where they arrive (the group sync delta and the entry endpoints):

- an entry with an unknown `kind` or split `mode` becomes an unsupported entry. It is shown as "Update the app to see this entry", and it cannot be edited or deleted. If an old build edited it, the old build would write back a shape that loses the new data;
- an unknown `category` becomes `other`;
- unknown fields are dropped;
- one entry that does not parse never fails the sync of its group.

Changes in Activity and the history are parsed the same way: one of an unknown `kind`, or with a snapshot this build rejects, becomes an unsupported change. It is shown as "Update the app to see this change" and cannot be undone. **1.0.0 does not have this**: an unknown change kind breaks its Activity and history screens, so the API must not send a new one to 1.0.0 (#247).

Balances of synced groups are computed by the API (`routes/balances.ts`), so they stay correct. A local group is only ever written by the build on the device, so it never holds unknown data.

## Rules for changing the API

- **Expand, migrate, contract.** Existing routes only grow: new optional fields, new routes. Never rename or remove a field, tighten input validation, or change what an existing field means. A shape is removed only after `minSupported` has passed the last version that used it.
- **Write routes accept every shape a supported version sends,** because an outbox can hold requests that a version built before the API changed.
- **New entry kinds, split modes and categories are safe to add,** because supported builds show them as unsupported entries or as `other`. **New change kinds are safe only once `minSupported` is 1.1.0.**
- **No `/v2` prefix.** A change that cannot be additive gets a new route next to the old one (for example `/entries/v2`). The old route is deleted once `minSupported` passes its last caller. The typed Hono client ([ADR-0013](./0013-hono-rest-instead-of-trpc.md)) only catches mismatches at compile time, and an installed build is not recompiled.
- **Order of a change:** deploy the API (expand), release the app, and only when the old version's share is negligible (from the `X-App-Version` tags), raise `minSupported` and delete the old code (contract).

## In-app notices

The API defines notices that the app shows to chosen versions, for example "A new version is available". A notice is a row in `app_notices`:

```ts
type AppNotice = {
  id: string;                         // uuid; the app remembers dismissals by id
  maxVersion: string;                 // shown while appVersion <= maxVersion
  minVersion?: string;                // to target one broken version
  platforms: ('ios' | 'android')[];
  startsAt?: string;
  endsAt?: string;
  presentation: 'banner' | 'modal';
  dismissible: boolean;
  action?: 'store' | { url: string }; // 'store' opens the platform's store page
  text: Partial<Record<Locale, { title: string; body: string; actionLabel?: string }>> & {
    en: { title: string; body: string; actionLabel?: string };
  };
};
```

- **The API filters, the app only shows.** `/app-config` returns only the notices that apply to the request's `ClientVersion`. The filter is a pure function, `noticeAppliesTo(notice, client, now)`, in `packages/shared`, with the time passed in so it stays pure. Web and requests without version headers get no notices, because `platforms` names only store builds. If the app filtered, its rules would be frozen in every build, and a criterion added later (a locale, signed-in users only) would be ignored by old builds, which would then show the notice to everyone.
- **The soft update prompt is a notice.** There is no separate `recommendedVersion`: a notice with `action: 'store'` and `maxVersion` set to the last old version does the job. The hard block stays `minSupported`, because it cannot be dismissed.
- **Rendering stays generic.** Plain text (title, body, an optional button), no markdown or HTML. An unknown `presentation` falls back to a banner. A notice that does not parse is skipped, and the others are still shown.
- **The banner sits above the group list in the inbox.** A modal is shown once. A dismissible notice is hidden after dismissal, kept on the device by `id`. A non-dismissible banner stays while the notice is active. To show the same content again, create a new notice with a new `id`.
- **Text falls back to English** when the app's locale has no translation.
- **The cached config is tied to the app version.** `/app-config` is cached on the device like the feature flags. A copy written by a different app version is ignored until the next fetch, so an update prompt disappears as soon as the user updates.
- **Editing.** Admins create, edit and end notices in the admin panel ([ADR-0028](./0028-admin-panel-on-the-web.md)), through `/admin/notices` (#240). Every change is written to the admin action log ([ADR-0030](./0030-append-only-admin-action-log.md)). The input schema, `NewAppNotice`, is stricter than `AppNotice`: what the app would skip or replace with a fallback is an error for the admin. SQL (runbook) stays as the fallback.

## Considered Options

- **Version in the URL (`/v1`, `/v2`) for the whole API:** rejected. It doubles every route for changes that are almost always additive, and it still needs a minimum version to ever drop `/v1`.
- **Filtering notices in the app:** rejected, see above.
- **Notices in an environment variable:** rejected. Changing a notice should not need a restart, and the admin panel is the natural place to edit them.
- **A `recommendedVersion` next to `minSupported`:** rejected. A notice already covers it, with its own text and the choice of dismissal.
- **Over-the-air updates (`expo-updates`):** a separate decision. They would shorten the skew for JavaScript-only changes, but not remove it: some users never restart the app, and native changes still go through the stores.

## Consequences

- 1.0.0 cannot ship without the headers, the 426 handling and the update screen, entry parsing at the boundary, and notice rendering.
- Every API change is reviewed against the rules above. A contract test (`apps/api/test/contract`, #241) catches breaks in CI. For each released version it replays the recorded requests against the current API, checks that every recorded field is still there with the same value, and parses the responses with that version's schemas. The recording is made once per release with `pnpm --filter @split-pay/api contract:record <version> <git ref>`, by the API of that release, and is committed with a bundle of its schemas, so CI needs no git history. Never edit a recording to make a change pass; delete it once `minSupported` is above its version.
- The contract test cannot see data that only newer versions create. Entries are covered by the rules above; a change kind 1.0.0 does not know breaks its Activity screen, so `change-kinds.test.ts` fails the type check when one is added.
- `minSupported` is the only way to make an old build stop. Raising it locks out everyone below it until they update, so the `X-App-Version` data has to justify it.
- Every route except the exempt ones depends on the version middleware. A bug there can lock out every version, so it needs tests at the version boundaries.
