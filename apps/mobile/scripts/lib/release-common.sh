# shellcheck shell=bash
# Shared helpers for scripts/release-ios.sh and scripts/release-android.sh.
# Sourced, not executed. The caller sets PLATFORM (ios|android) before sourcing.

# --- output -------------------------------------------------------------------

LOG_FILE=

say() {
  printf '%s\n' "$*"
  if [ -n "$LOG_FILE" ]; then printf '%s\n' "$*" >>"$LOG_FILE"; fi
}
step() { say ""; say "==> $*"; }
warn() { say "warning: $*" >&2; }
die() {
  printf 'release-%s: error: %s\n' "$PLATFORM" "$*" >&2
  if [ -n "$LOG_FILE" ]; then printf 'error: %s\n' "$*" >>"$LOG_FILE"; fi
  exit 1
}

# Runs a command with all its output appended to LOG_FILE. On failure prints the
# last lines of the log and aborts.
run_logged() {
  printf '\n$ %s\n' "$*" >>"$LOG_FILE"
  if ! "$@" >>"$LOG_FILE" 2>&1; then
    printf '\n--- last 40 lines of %s ---\n' "$LOG_FILE" >&2
    tail -n 40 "$LOG_FILE" >&2
    die "command failed: $1 (full log: $LOG_FILE)"
  fi
}

start_log() {
  local dir="$MOBILE_DIR/build-logs"
  mkdir -p "$dir"
  LOG_FILE="$dir/release-$PLATFORM-$(date +%Y%m%d-%H%M%S).log"
  : >"$LOG_FILE"
  say "log: $LOG_FILE"
}

# --- options ------------------------------------------------------------------

OPT_ENV=production
OPT_BUILD_NUMBER=
OPT_BUMP=1
OPT_VERSION=
OPT_UPLOAD=1
OPT_ALLOW_BRANCH=0
OPT_DRY_RUN=0
OPT_OFFLINE=0

# Parses one common option and sets CONSUMED to the number of arguments it took
# (0 = not a common option). Usage: parse_common_option "$@"; shift "$CONSUMED"
CONSUMED=0
parse_common_option() {
  CONSUMED=1
  case "$1" in
    --env) OPT_ENV="${2:?--env needs production or staging}"; CONSUMED=2 ;;
    --build-number) OPT_BUILD_NUMBER="${2:?--build-number needs a number}"; CONSUMED=2 ;;
    --version) OPT_VERSION="${2:?--version needs X.Y.Z}"; CONSUMED=2 ;;
    --no-bump) OPT_BUMP=0 ;;
    --no-upload) OPT_UPLOAD=0 ;;
    --allow-branch) OPT_ALLOW_BRANCH=1 ;;
    --dry-run) OPT_DRY_RUN=1 ;;
    --offline) OPT_OFFLINE=1 ;;
    *) CONSUMED=0 ;;
  esac
}

validate_common_options() {
  case "$OPT_ENV" in production|staging) ;; *) die "--env must be production or staging, not $OPT_ENV" ;; esac
  if [ -n "$OPT_BUILD_NUMBER" ]; then
    case "$OPT_BUILD_NUMBER" in *[!0-9]*|0*) die "--build-number must be a positive integer" ;; esac
    [ "$OPT_BUMP" = 1 ] || die "--build-number and --no-bump exclude each other"
  fi
  if [ -n "$OPT_VERSION" ]; then
    printf '%s' "$OPT_VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || die "--version must look like X.Y.Z"
  fi
}

# --- paths and env files ------------------------------------------------------

# MOBILE_DIR: apps/mobile of the checkout the script runs from.
# MAIN_MOBILE_DIR: apps/mobile of the main checkout (first `git worktree list` entry).
init_paths() {
  MOBILE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
  REPO_DIR="$(git -C "$MOBILE_DIR" rev-parse --show-toplevel)"
  local main
  main="$(git -C "$MOBILE_DIR" worktree list --porcelain | sed -n '1s/^worktree //p')"
  MAIN_MOBILE_DIR="${main:-$REPO_DIR}/apps/mobile"
}

# Prints the path of an env file: this checkout's apps/mobile first, then the main
# checkout's. Aborts if neither has it.
resolve_env_file() {
  local name="$1"
  if [ -f "$MOBILE_DIR/$name" ]; then
    printf '%s\n' "$MOBILE_DIR/$name"
  elif [ -f "$MAIN_MOBILE_DIR/$name" ]; then
    printf '%s\n' "$MAIN_MOBILE_DIR/$name"
  else
    die "$name not found in $MOBILE_DIR or $MAIN_MOBILE_DIR (see apps/mobile/AGENTS.md, Releases)"
  fi
}

load_env_file() {
  set -a
  # shellcheck disable=SC1090
  . "$1"
  set +a
}

# Loads the build env (.env.<env>.local) and the release credentials
# (.env.release.local). Sets BUILD_ENV_FILE, RELEASE_ENV_FILE, WEB_HOST.
load_release_env() {
  BUILD_ENV_FILE="$(resolve_env_file ".env.$OPT_ENV.local")"
  RELEASE_ENV_FILE="$(resolve_env_file ".env.release.local")"
  load_env_file "$BUILD_ENV_FILE"
  load_env_file "$RELEASE_ENV_FILE"
  export NODE_ENV=production

  case "${EXPO_PUBLIC_WEB_URL:-}" in
    https://*) ;;
    *) die "EXPO_PUBLIC_WEB_URL in $BUILD_ENV_FILE must be an https URL" ;;
  esac
  WEB_HOST="${EXPO_PUBLIC_WEB_URL#https://}"
  WEB_HOST="${WEB_HOST%%/*}"
  [ -n "${EXPO_PUBLIC_API_URL:-}" ] || die "EXPO_PUBLIC_API_URL is not set in $BUILD_ENV_FILE"
  [ -n "${SENTRY_AUTH_TOKEN:-}" ] || warn "SENTRY_AUTH_TOKEN is not set: no source maps or debug symbols will reach Sentry"
}

require_vars() {
  local name
  for name in "$@"; do
    [ -n "${!name:-}" ] || die "$name is not set in $RELEASE_ENV_FILE (template: apps/mobile/.env.release.example)"
  done
}

require_files() {
  local name
  for name in "$@"; do
    [ -f "${!name}" ] || die "$name points to a missing file: ${!name}"
  done
}

require_tools() {
  local tool
  for tool in "$@"; do
    command -v "$tool" >/dev/null 2>&1 || die "required tool not found: $tool"
  done
}

# --- git ----------------------------------------------------------------------

# Clean tree and main branch. In a dry run both only warn.
check_git_state() {
  BRANCH="$(git -C "$REPO_DIR" rev-parse --abbrev-ref HEAD)"
  if [ -n "$(git -C "$REPO_DIR" status --porcelain)" ]; then
    if [ "$OPT_DRY_RUN" = 1 ]; then
      warn "working tree is not clean (a real run would stop here)"
    else
      die "working tree is not clean: commit or discard changes so the build matches a commit"
    fi
  fi
  if [ "$BRANCH" != main ]; then
    if [ "$OPT_ALLOW_BRANCH" = 1 ]; then
      warn "building from branch $BRANCH, not main (--allow-branch)"
    elif [ "$OPT_DRY_RUN" = 1 ]; then
      warn "on branch $BRANCH, not main: a real run needs --allow-branch"
    else
      die "on branch $BRANCH, not main (pass --allow-branch to build it anyway)"
    fi
  fi
}

# Commits app.json if it changed (build number and/or version only).
# $1: what the build number is called in the subject, e.g. "iOS build number".
commit_app_json() {
  local label="$1" subject body=
  if git -C "$REPO_DIR" diff --quiet -- apps/mobile/app.json; then
    say "app.json unchanged, nothing to commit"
    return 0
  fi
  if [ "$NEXT_BUILD" != "$CURRENT_BUILD" ]; then
    subject="chore(mobile): bump $label to $NEXT_BUILD"
    if [ "$NEXT_VERSION" != "$CURRENT_VERSION" ]; then body="Set expo.version to $NEXT_VERSION."; fi
  else
    subject="chore(mobile): set version to $NEXT_VERSION"
  fi
  if [ -n "$body" ]; then
    git -C "$REPO_DIR" commit --quiet -m "$subject" -m "$body" -- apps/mobile/app.json
  else
    git -C "$REPO_DIR" commit --quiet -m "$subject" -- apps/mobile/app.json
  fi
  say "committed: $subject ($(git -C "$REPO_DIR" rev-parse --short HEAD))"
}

# --- app.json -----------------------------------------------------------------

# Reads a value from app.json. $1: JS expression on `expo`, e.g. ios.buildNumber.
app_json_get() {
  node -e 'const a = require(process.argv[1]); console.log(process.argv[2].split(".").reduce((o, k) => o[k], a.expo))' \
    "$MOBILE_DIR/app.json" "$1"
}

# Sets build number and, optionally, version in app.json.
# $1: ios.buildNumber | android.versionCode, $2: value, $3: version or empty.
app_json_set() {
  node -e '
    const fs = require("fs");
    const [file, key, value, version] = process.argv.slice(1);
    const app = JSON.parse(fs.readFileSync(file, "utf8"));
    const [platform, field] = key.split(".");
    app.expo[platform][field] = platform === "ios" ? String(value) : Number(value);
    if (version) app.expo.version = version;
    fs.writeFileSync(file, JSON.stringify(app, null, 2) + "\n");
  ' "$MOBILE_DIR/app.json" "$1" "$2" "${3:-}"
}

# Highest build number and version the store already has (read-only lookup, see
# lib/store-build-number.mjs). Sets STORE_BUILD and STORE_VERSION; both stay empty
# with --offline. $1: bundle id / package name.
STORE_BUILD=
STORE_VERSION=
lookup_store_build() {
  if [ "$OPT_OFFLINE" = 1 ]; then
    warn "--offline: not asking the store for its highest build number; the store may already have the one chosen"
    return 0
  fi
  local out line
  out="$(node "$SCRIPT_DIR/lib/store-build-number.mjs" "$PLATFORM" "$1")" ||
    die "could not read the highest build number from the store (see above); fix the credentials or pass --offline"
  while IFS= read -r line; do
    case "$line" in
      BUILD=*) STORE_BUILD="${line#BUILD=}" ;;
      VERSION=*) STORE_VERSION="${line#VERSION=}" ;;
    esac
  done <<<"$out"
  case "$STORE_BUILD" in ''|*[!0-9]*) die "unexpected store lookup output: $out" ;; esac
}

# Exit status 0 if version $1 is greater than $2 (both X.Y.Z).
version_gt() {
  local a1 a2 a3 b1 b2 b3
  IFS=. read -r a1 a2 a3 <<<"$1"
  IFS=. read -r b1 b2 b3 <<<"$2"
  [ "$a1" != "$b1" ] && { [ "$a1" -gt "$b1" ]; return; }
  [ "$a2" != "$b2" ] && { [ "$a2" -gt "$b2" ]; return; }
  [ "$a3" -gt "$b3" ]
}

# Sets CURRENT_BUILD, NEXT_BUILD, CURRENT_VERSION, NEXT_VERSION and VERSION_WARNING
# from app.json, the store lookup and the options. $1: ios.buildNumber | android.versionCode.
plan_build_number() {
  CURRENT_BUILD="$(app_json_get "$1")"
  CURRENT_VERSION="$(app_json_get version)"
  NEXT_VERSION="${OPT_VERSION:-$CURRENT_VERSION}"
  local floor="$CURRENT_BUILD"
  if [ -n "$STORE_BUILD" ] && [ "$STORE_BUILD" -gt "$floor" ]; then floor="$STORE_BUILD"; fi
  if [ "$OPT_BUMP" = 0 ]; then
    NEXT_BUILD="$CURRENT_BUILD"
    if [ -n "$STORE_BUILD" ] && [ "$CURRENT_BUILD" -le "$STORE_BUILD" ] && [ "$OPT_UPLOAD" = 1 ]; then
      die "--no-bump keeps $1 $CURRENT_BUILD, but the store already has build $STORE_BUILD: the upload would be rejected (drop --no-bump, or add --no-upload)"
    fi
  elif [ -n "$OPT_BUILD_NUMBER" ]; then
    NEXT_BUILD="$OPT_BUILD_NUMBER"
    if [ -n "$STORE_BUILD" ] && [ "$NEXT_BUILD" -le "$STORE_BUILD" ]; then
      die "--build-number $NEXT_BUILD is not above the store's highest build $STORE_BUILD: the upload would be rejected (use $((floor + 1)) or more, or omit --build-number)"
    fi
    [ "$NEXT_BUILD" -gt "$CURRENT_BUILD" ] || die "--build-number $NEXT_BUILD is not above $1 $CURRENT_BUILD in app.json"
  else
    NEXT_BUILD=$((floor + 1))
  fi
  VERSION_WARNING=
  if [ -z "$OPT_VERSION" ] && [ -n "$STORE_VERSION" ] && version_gt "$STORE_VERSION" "$CURRENT_VERSION"; then
    VERSION_WARNING="the store already has version $STORE_VERSION, above expo.version $CURRENT_VERSION in app.json: pass --version $STORE_VERSION (or higher) unless the lower version is intended"
  fi
}

apply_build_number() {
  if [ "$NEXT_BUILD" != "$CURRENT_BUILD" ] || [ "$NEXT_VERSION" != "$CURRENT_VERSION" ]; then
    step "app.json: $1 $CURRENT_BUILD -> $NEXT_BUILD, version $CURRENT_VERSION -> $NEXT_VERSION"
    app_json_set "$1" "$NEXT_BUILD" "$OPT_VERSION"
  else
    step "app.json: keeping $1 $CURRENT_BUILD, version $CURRENT_VERSION"
  fi
}

# --- deployed API -------------------------------------------------------------

# What the API build depends on: commits touching these change what the API serves.
API_SOURCE_PATHS=(apps/api packages/shared)

# Compares the commit the API at EXPO_PUBLIC_API_URL runs (GET /version) with HEAD.
# Production is deployed by hand and can lag behind main; a build that needs newer API
# code crashes against it. Only warns (like VERSION_WARNING), never stops the run.
# Sets API_COMMIT (deployed SHA or empty), API_WARNING and API_PENDING (one commit per line).
API_COMMIT=
API_WARNING=
API_PENDING=
check_deployed_api() {
  local url="${EXPO_PUBLIC_API_URL%/}/version" body
  API_COMMIT='' API_WARNING='' API_PENDING=''
  if ! body="$(curl -fsS --max-time 10 "$url" 2>&1)"; then
    API_WARNING="cannot verify which commit the API runs: $url failed (${body:-no response}). Before releasing, make sure the $OPT_ENV API is deployed from a commit with every apps/api and packages/shared change this build needs"
    return 0
  fi
  API_COMMIT="$(node -e '
    try { const c = JSON.parse(process.argv[1]).commit; if (typeof c === "string" && /^[0-9a-f]{7,40}$/.test(c)) console.log(c); } catch {}
  ' "$body")"
  if [ -z "$API_COMMIT" ]; then
    API_WARNING="cannot verify which commit the API runs: $url reports no commit (is SOURCE_COMMIT set in the container?)"
    return 0
  fi
  if ! git -C "$REPO_DIR" cat-file -e "$API_COMMIT^{commit}" 2>/dev/null; then
    git -C "$REPO_DIR" fetch --quiet origin 2>/dev/null || true
  fi
  if ! git -C "$REPO_DIR" cat-file -e "$API_COMMIT^{commit}" 2>/dev/null; then
    API_WARNING="the API runs commit $API_COMMIT, which this checkout does not have (even after git fetch): cannot tell whether it is behind"
    return 0
  fi
  API_PENDING="$(git -C "$REPO_DIR" log --format='%h %s' "$API_COMMIT..HEAD" -- "${API_SOURCE_PATHS[@]}")"
  if [ -n "$API_PENDING" ]; then
    API_WARNING="the $OPT_ENV API runs $(git -C "$REPO_DIR" rev-parse --short "$API_COMMIT"), which lacks $(printf '%s\n' "$API_PENDING" | wc -l | tr -d ' ') commit(s) to ${API_SOURCE_PATHS[*]} in this build. If the app needs them, deploy the API first (docs/runbook.md, Deploys):"
  fi
}

print_api_check() {
  if [ -n "$API_COMMIT" ]; then
    say "deployed API:      $API_COMMIT ($EXPO_PUBLIC_API_URL)"
  else
    say "deployed API:      unknown ($EXPO_PUBLIC_API_URL)"
  fi
  if [ -n "$API_WARNING" ]; then
    say ""
    say "!!! API WARNING: $API_WARNING"
    local line
    if [ -n "$API_PENDING" ]; then
      while IFS= read -r line; do say "      $line"; done <<<"$API_PENDING"
    fi
  fi
}

# --- plan ---------------------------------------------------------------------

print_common_plan() {
  say "platform:          $PLATFORM"
  say "repo:              $REPO_DIR (branch $BRANCH)"
  say "build env file:    $BUILD_ENV_FILE"
  say "release env file:  $RELEASE_ENV_FILE"
  say "EXPO_PUBLIC_WEB_URL=$EXPO_PUBLIC_WEB_URL (associated host $WEB_HOST)"
  say "EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL"
  say "version:           $CURRENT_VERSION -> $NEXT_VERSION"
  say "build number:      app.json $CURRENT_BUILD, store max ${STORE_BUILD:-unknown (--offline)} -> $NEXT_BUILD"
  say "upload:            $([ "$OPT_UPLOAD" = 1 ] && echo yes || echo 'no (--no-upload)')"
  say "commit app.json:   $([ "$OPT_UPLOAD" = 1 ] && echo 'after a successful upload' || echo no)"
  say "log dir:           $MOBILE_DIR/build-logs"
  if [ -n "$VERSION_WARNING" ]; then
    say ""
    say "!!! VERSION WARNING: $VERSION_WARNING"
  fi
  print_api_check
}

common_steps_before_prebuild() {
  step "Installing dependencies"
  run_logged pnpm --dir "$REPO_DIR" install --frozen-lockfile
}

run_prebuild() {
  step "Generating the native project (expo prebuild --clean --platform $PLATFORM)"
  cd "$MOBILE_DIR" || die "cannot cd to $MOBILE_DIR"
  run_logged npx expo prebuild --clean --platform "$PLATFORM"
}
