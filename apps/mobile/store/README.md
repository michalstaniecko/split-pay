# Store listings

Store listing text for Tabwick (`app.tabwick`) in English and Polish, laid out as fastlane metadata.

- `play/metadata/<locale>/` (`en-US`, `pl-PL`): Google Play, uploaded with `fastlane supply --metadata_path apps/mobile/store/play/metadata`. `changelogs/<versionCode>.txt` holds the release notes for that build.
- `app-store/metadata/<locale>/` (`en-US`, `pl`): App Store, uploaded with `fastlane deliver --metadata_path apps/mobile/store/app-store/metadata`. Files at the top level (copyright, categories) apply to every locale. Add `release_notes.txt` per locale from the second version on.

Limits: Play title 30, short description 80, full description 4000, release notes 500 characters. App Store name and subtitle 30, promotional text 170, description 4000 characters, keywords 100 bytes (comma-separated, no spaces; Polish letters with diacritics count as 2 bytes). Files have no trailing newline.

Copy follows `docs/SPEC.md` and `GLOSSARY.md`; the Polish text uses the app's own wording from `src/locales/pl/messages.po`. Claim only features the app has.

Screenshots, the feature graphic and the promo videos are not here: they live under `store/` on the `chore/store-screenshots` branch.

## Publishing

Keys stay outside the repo; see `../AGENTS.md` (*Building*) for the Play service account.

**Google Play.** Build a temporary metadata directory: copy `play/metadata`, then add per locale `images/icon.png` and `images/featureGraphic.png` (from `brand/final/export/android/`) and `images/phoneScreenshots/` (from `chore/store-screenshots`, ordered 02, 03, 04, 05, 06, 07, 01, 08). The promo video is the YouTube URL in `video.txt`. Then:

```sh
fastlane supply --json_key <service-account.json> --package_name app.tabwick --metadata_path <dir> \
  --skip_upload_apk --skip_upload_aab --version_code <n> --track internal
```

Read the live listing back with `fastlane supply init --track internal`; without `--track` it fails on the empty production track.

**App Store.**

```sh
fastlane deliver --api_key_path <asc-key.json> --app_identifier app.tabwick --app_version <version> \
  --metadata_path app-store/metadata --screenshots_path <dir> \
  --skip_binary_upload --overwrite_screenshots --force --submit_for_review false
```

The App Store Connect API key needs the **App Manager** role; a Developer-role key gets 403 on every metadata write. deliver does not upload App Previews: use the App Store Connect API (create an `appPreviewSets` entry, then reserve and upload an `appPreviews` asset). App Privacy and the review contact and demo account are set in the App Store Connect web UI.
