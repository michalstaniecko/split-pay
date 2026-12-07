# Store listings

Store listing text for Tabwick (`app.tabwick`) in English and Polish, laid out as fastlane metadata.

- `play/metadata/<locale>/` (`en-US`, `pl-PL`): Google Play, uploaded with `fastlane supply --metadata_path apps/mobile/store/play/metadata`. `changelogs/<versionCode>.txt` holds the release notes for that build.
- `app-store/metadata/<locale>/` (`en-US`, `pl`): App Store, uploaded with `fastlane deliver --metadata_path apps/mobile/store/app-store/metadata`. Files at the top level (copyright, categories) apply to every locale. Add `release_notes.txt` per locale from the second version on.

Limits: Play title 30, short description 80, full description 4000, release notes 500 characters. App Store name and subtitle 30, promotional text 170, description 4000 characters, keywords 100 bytes (comma-separated, no spaces; Polish letters with diacritics count as 2 bytes). Files have no trailing newline.

Copy follows `docs/SPEC.md` and `GLOSSARY.md`; the Polish text uses the app's own wording from `src/locales/pl/messages.po`. Claim only features the app has.

Screenshots, the feature graphic and the promo videos are not here: they live under `store/` on the `chore/store-screenshots` branch.
