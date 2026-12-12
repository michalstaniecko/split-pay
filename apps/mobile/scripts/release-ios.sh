#!/usr/bin/env bash
# Builds the iOS app locally (ADR-0015) and uploads it to TestFlight.
#
#   pnpm release:ios [options]          (from the repo root)
#
# Options:
#   --env production|staging   build env file .env.<env>.local (default production)
#   --build-number N           set ios.buildNumber to N (default: max(app.json, App Store Connect) + 1)
#   --no-bump                  keep ios.buildNumber from app.json (must be above App Store Connect's)
#   --version X.Y.Z            also set expo.version
#   --no-upload                archive only; nothing is uploaded or committed
#   --allow-branch             allow building from a branch other than main
#   --offline                  skip the App Store Connect build number lookup (app.json + 1)
#   --dry-run                  check prerequisites, print the plan, change nothing
#   -h, --help                 show this help
#
# Needs apps/mobile/.env.<env>.local and .env.release.local (this checkout first, then
# the main checkout), Xcode, and an App Store Connect API key (ASC_KEY_*).
# After a successful upload commits app.json: "chore(mobile): bump iOS build number to N".
set -euo pipefail

PLATFORM=ios
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR source=lib/release-common.sh
. "$SCRIPT_DIR/lib/release-common.sh"

usage() { sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; }

while [ $# -gt 0 ]; do
  parse_common_option "$@"
  if [ "$CONSUMED" -gt 0 ]; then shift "$CONSUMED"; continue; fi
  case "$1" in
    -h|--help) usage; exit 0 ;;
    *) usage >&2; die "unknown option: $1" ;;
  esac
done
validate_common_options

SCHEME=Tabwick
TEAM_ID=8A9ZJPAGY8
BUILD_KEY=ios.buildNumber

# --- preflight ----------------------------------------------------------------

[ "$(uname -s)" = Darwin ] || die "iOS builds need macOS with Xcode"
require_tools git node pnpm npx curl xcodebuild
init_paths
cd "$MOBILE_DIR"
check_git_state
load_release_env
require_vars ASC_KEY_ID ASC_ISSUER_ID ASC_KEY_PATH
require_files ASC_KEY_PATH
lookup_store_build "$(app_json_get ios.bundleIdentifier)"
plan_build_number "$BUILD_KEY"
check_deployed_api

ASC_AUTH=(
  -allowProvisioningUpdates
  -authenticationKeyPath "$ASC_KEY_PATH"
  -authenticationKeyID "$ASC_KEY_ID"
  -authenticationKeyIssuerID "$ASC_ISSUER_ID"
)

if [ "$OPT_DRY_RUN" = 1 ]; then
  step "Plan (dry run, nothing changed)"
  print_common_plan
  say "xcode:             $(xcodebuild -version | head -n 1)"
  say "team / bundle:     $TEAM_ID / $(app_json_get ios.bundleIdentifier)"
  say "ASC key:           $ASC_KEY_ID ($ASC_KEY_PATH)"
  say "archive:           \$TMPDIR/tabwick-ios-$NEXT_VERSION-$NEXT_BUILD.*/$SCHEME.xcarchive"
  say "upload target:     App Store Connect / TestFlight"
  exit 0
fi

# --- build --------------------------------------------------------------------

start_log
print_common_plan
apply_build_number "$BUILD_KEY"
common_steps_before_prebuild
run_prebuild

entitlements="ios/$SCHEME/$SCHEME.entitlements"
grep -q "applinks:$WEB_HOST" "$entitlements" ||
  die "$entitlements has no applinks:$WEB_HOST: group links would open in the browser"
say "associated domain: applinks:$WEB_HOST"

work_dir="$(mktemp -d "${TMPDIR:-/tmp}/tabwick-ios-$NEXT_VERSION-$NEXT_BUILD.XXXXXX")"
archive="$work_dir/$SCHEME.xcarchive"

step "Archiving $NEXT_VERSION ($NEXT_BUILD), this takes several minutes"
run_logged xcodebuild -workspace "ios/$SCHEME.xcworkspace" -scheme "$SCHEME" -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$archive" "${ASC_AUTH[@]}" archive

if [ "$OPT_UPLOAD" = 0 ]; then
  step "Done without upload (app.json not committed)"
  say "artifact:     $archive"
  say "build number: $NEXT_BUILD (version $NEXT_VERSION)"
  exit 0
fi

# Holds no secrets: team id and signing style only, so it is written on the fly.
cat >"$work_dir/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>$TEAM_ID</string>
  <key>signingStyle</key><string>automatic</string>
</dict>
</plist>
PLIST

step "Uploading to App Store Connect"
run_logged xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist "$work_dir/ExportOptions.plist" \
  -exportPath "$work_dir/export" "${ASC_AUTH[@]}"
grep -q 'Upload succeeded' "$LOG_FILE" ||
  warn "xcodebuild did not print \"Upload succeeded\": check App Store Connect and $LOG_FILE"

step "Committing app.json"
commit_app_json "iOS build number"

step "Uploaded $NEXT_VERSION ($NEXT_BUILD) to App Store Connect"
say "artifact:     $archive"
say "build number: $NEXT_BUILD (version $NEXT_VERSION)"
say "It shows up in TestFlight after Apple processes it (usually 5-30 minutes)."
