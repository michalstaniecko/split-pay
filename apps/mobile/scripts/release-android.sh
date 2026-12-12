#!/usr/bin/env bash
# Builds the Android app bundle locally (ADR-0015) and uploads it to the Play internal track.
#
#   pnpm release:android [options]      (from the repo root)
#
# Options:
#   --env production|staging   build env file .env.<env>.local (default production)
#   --build-number N           set android.versionCode to N (default: max(app.json, Play) + 1)
#   --no-bump                  keep android.versionCode from app.json (must be above Play's)
#   --version X.Y.Z            also set expo.version
#   --no-upload                build only; nothing is uploaded or committed
#   --draft                    upload as a draft release (needed while the Play app is a draft)
#   --allow-branch             allow building from a branch other than main
#   --offline                  skip the Google Play versionCode lookup (app.json + 1)
#   --dry-run                  check prerequisites, print the plan, change nothing
#   -h, --help                 show this help
#
# Needs apps/mobile/.env.<env>.local and .env.release.local (this checkout first, then
# the main checkout), Java, fastlane, and the upload key in ~/.gradle/gradle.properties.
# After a successful upload commits app.json: "chore(mobile): bump Android versionCode to N".
set -euo pipefail

PLATFORM=android
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR source=lib/release-common.sh
. "$SCRIPT_DIR/lib/release-common.sh"

usage() { sed -n '2,21p' "$0" | sed 's/^# \{0,1\}//'; }

OPT_DRAFT=0
while [ $# -gt 0 ]; do
  parse_common_option "$@"
  if [ "$CONSUMED" -gt 0 ]; then shift "$CONSUMED"; continue; fi
  case "$1" in
    --draft) OPT_DRAFT=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; die "unknown option: $1" ;;
  esac
done
validate_common_options

BUILD_KEY=android.versionCode
TRACK=internal
RELEASE_STATUS=completed
[ "$OPT_DRAFT" = 0 ] || RELEASE_STATUS=draft
AAB_REL=android/app/build/outputs/bundle/release/app-release.aab

# Normalizes a SHA-256 fingerprint: no colons or spaces, upper case.
normalize_fingerprint() { printf '%s' "$1" | tr -d ': \t' | tr '[:lower:]' '[:upper:]'; }

# Reads a property from the Gradle user properties without printing anything secret.
gradle_property() {
  local file="${GRADLE_USER_HOME:-$HOME/.gradle}/gradle.properties"
  [ -f "$file" ] || return 0
  sed -n "s/^[[:space:]]*$1[[:space:]]*=[[:space:]]*//p" "$file" | tail -n 1
}

# --- preflight ----------------------------------------------------------------

require_tools git node pnpm npx curl java keytool
[ "$OPT_UPLOAD" = 0 ] || require_tools fastlane
init_paths
cd "$MOBILE_DIR"
check_git_state
load_release_env
require_vars ANDROID_UPLOAD_CERT_SHA256
if [ "$OPT_UPLOAD" = 1 ] || [ "$OPT_OFFLINE" = 0 ]; then
  require_vars PLAY_SERVICE_ACCOUNT_JSON
  require_files PLAY_SERVICE_ACCOUNT_JSON
fi
EXPECTED_SHA256="$(normalize_fingerprint "$ANDROID_UPLOAD_CERT_SHA256")"
[[ "$EXPECTED_SHA256" =~ ^[0-9A-F]{64}$ ]] ||
  die "ANDROID_UPLOAD_CERT_SHA256 in $RELEASE_ENV_FILE is not a SHA-256 fingerprint"

# Without these, withUploadKeySigning (app.config.ts) silently signs with the debug key.
for prop in TABWICK_UPLOAD_STORE_FILE TABWICK_UPLOAD_STORE_PASSWORD TABWICK_UPLOAD_KEY_ALIAS TABWICK_UPLOAD_KEY_PASSWORD; do
  [ -n "$(gradle_property "$prop")" ] ||
    die "$prop is missing from ${GRADLE_USER_HOME:-$HOME/.gradle}/gradle.properties (see apps/mobile/AGENTS.md, Releases)"
done
UPLOAD_STORE_FILE="$(gradle_property TABWICK_UPLOAD_STORE_FILE)"
[ -f "$UPLOAD_STORE_FILE" ] || die "TABWICK_UPLOAD_STORE_FILE points to a missing file: $UPLOAD_STORE_FILE"

PACKAGE="$(app_json_get android.package)"
lookup_store_build "$PACKAGE"
plan_build_number "$BUILD_KEY"
check_deployed_api

if [ "$OPT_DRY_RUN" = 1 ]; then
  step "Plan (dry run, nothing changed)"
  print_common_plan
  say "java:              $(java -version 2>&1 | head -n 1)"
  say "package:           $PACKAGE"
  say "upload keystore:   $UPLOAD_STORE_FILE"
  say "expected signer:   $ANDROID_UPLOAD_CERT_SHA256"
  say "artifact:          $MOBILE_DIR/$AAB_REL"
  if [ "$OPT_UPLOAD" = 1 ]; then
    say "upload target:     Google Play, track $TRACK, release status $RELEASE_STATUS"
    say "service account:   $PLAY_SERVICE_ACCOUNT_JSON"
  fi
  exit 0
fi

# --- build --------------------------------------------------------------------

start_log
print_common_plan
apply_build_number "$BUILD_KEY"
common_steps_before_prebuild
run_prebuild

manifest=android/app/src/main/AndroidManifest.xml
if ! grep -q 'android:autoVerify="true"' "$manifest" || ! grep -q "android:host=\"$WEB_HOST\"" "$manifest"; then
  die "$manifest has no auto-verified intent filter for $WEB_HOST: group links would open in the browser"
fi
say "verified app link host: $WEB_HOST"

step "Building the release bundle $NEXT_VERSION ($NEXT_BUILD), this takes several minutes"
(cd android && run_logged ./gradlew --no-daemon :app:bundleRelease)
aab="$MOBILE_DIR/$AAB_REL"
[ -f "$aab" ] || die "bundle not found at $aab"

step "Checking the bundle signer"
actual_line="$(keytool -printcert -jarfile "$aab" 2>/dev/null | sed -n '/SHA256:/{p;q;}' || true)"
actual_sha256="$(normalize_fingerprint "${actual_line#*SHA256:}")"
[ -n "$actual_sha256" ] || die "could not read the signer of $aab"
[ "$actual_sha256" = "$EXPECTED_SHA256" ] ||
  die "bundle is signed by $actual_sha256, not the upload key $EXPECTED_SHA256 (debug key fallback? check ~/.gradle/gradle.properties)"
say "signed with the upload key ($ANDROID_UPLOAD_CERT_SHA256)"

if [ "$OPT_UPLOAD" = 0 ]; then
  step "Done without upload (app.json not committed)"
  say "artifact:     $aab"
  say "build number: $NEXT_BUILD (version $NEXT_VERSION)"
  exit 0
fi

step "Uploading to Google Play ($TRACK track, $RELEASE_STATUS)"
FASTLANE_SKIP_UPDATE_CHECK=1 FASTLANE_HIDE_CHANGELOG=1 FASTLANE_DISABLE_COLORS=1 \
  LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8 \
  run_logged fastlane run upload_to_play_store \
  package_name:"$PACKAGE" \
  track:"$TRACK" \
  release_status:"$RELEASE_STATUS" \
  aab:"$aab" \
  json_key:"$PLAY_SERVICE_ACCOUNT_JSON" \
  skip_upload_apk:true \
  skip_upload_metadata:true \
  skip_upload_changelogs:true \
  skip_upload_images:true \
  skip_upload_screenshots:true

step "Committing app.json"
commit_app_json "Android versionCode"

step "Uploaded $NEXT_VERSION ($NEXT_BUILD) to Google Play ($TRACK, $RELEASE_STATUS)"
say "artifact:     $aab"
say "build number: $NEXT_BUILD (version $NEXT_VERSION)"
if [ "$RELEASE_STATUS" = draft ]; then
  say "The release is a draft: roll it out to internal testers in Play Console."
else
  say "Internal testers get it once Play finishes processing (usually minutes)."
fi
