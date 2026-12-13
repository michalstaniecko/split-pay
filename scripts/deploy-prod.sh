#!/usr/bin/env bash
# Deploy production through the Coolify API: the API first, then the web app and the website.
# Coolify builds the current head of main for each one.
#
#   pnpm deploy:prod --dry-run      # show the plan and checks, deploy nothing
#   pnpm deploy:prod                # api, then web, then www
#   pnpm deploy:prod api            # only the listed apps (api | web | www), always in that order
#
# Stops before deploying when origin/main has API commits staging does not run yet
# (staging has not caught up, so they are untested), or when the API deploy does not end
# on the new commit (Coolify keeps the old container when the new one is unhealthy).
#
# Needs: the Coolify token in the macOS Keychain (service tabwick-coolify-deploy, "deploy"
# permission only) and ~/.config/split-pay/coolify-prod.env with COOLIFY_URL and the three
# app uuids. See docs/runbook.md, Deploys.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CONFIG="${SPLIT_PAY_COOLIFY_ENV:-$HOME/.config/split-pay/coolify-prod.env}"
KEYCHAIN_SERVICE=tabwick-coolify-deploy
PROD_API=https://api.tabwick.app
STAGE_API=https://api-stage.splitpay.on.ihumbak.website
API_SOURCE_PATHS=(apps/api packages/shared)
TIMEOUT_SECONDS=1200
POLL_SECONDS=15

usage() { sed -n "2,16p" "$0" | sed 's/^# \{0,1\}//'; }
die() { echo "deploy:prod: $*" >&2; exit 1; }

DRY_RUN=0
SELECTED=""
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    -h | --help) usage; exit 0 ;;
    api | web | www) SELECTED="$SELECTED $arg" ;;
    *) echo "unknown argument: $arg" >&2; usage >&2; exit 2 ;;
  esac
done
# Fixed order regardless of how the arguments were given: the API first (migrations).
APPS=()
for app in api web www; do
  if [ -z "$SELECTED" ] || [[ " $SELECTED " == *" $app "* ]]; then APPS+=("$app"); fi
done

# --- configuration -----------------------------------------------------------------
[ -f "$CONFIG" ] || die "missing $CONFIG (COOLIFY_URL, COOLIFY_API_UUID, COOLIFY_WEB_UUID, COOLIFY_WWW_UUID; see docs/runbook.md, Deploys)"
# shellcheck disable=SC1090
. "$CONFIG"
: "${COOLIFY_URL:?set COOLIFY_URL in $CONFIG}"
COOLIFY_URL="${COOLIFY_URL%/}"

app_uuid() {
  case "$1" in
    api) echo "${COOLIFY_API_UUID:-}" ;;
    web) echo "${COOLIFY_WEB_UUID:-}" ;;
    www) echo "${COOLIFY_WWW_UUID:-}" ;;
  esac
}
app_name() {
  case "$1" in
    api) echo api-prod-split-pay ;;
    web) echo app-prod-split-pay ;;
    www) echo www-prod-split-pay ;;
  esac
}
for app in "${APPS[@]}"; do
  uuid="$(app_uuid "$app")"
  [[ "$uuid" =~ ^[a-z0-9]{10,}$ ]] || die "set a valid uuid for $(app_name "$app") in $CONFIG (got '${uuid}')"
done

TOKEN="$(security find-generic-password -s "$KEYCHAIN_SERVICE" -w 2>/dev/null)" \
  || die "no Coolify token in the Keychain (service $KEYCHAIN_SERVICE)"

# The token goes to curl through stdin, never on the command line (visible in ps).
coolify() { # coolify <path> [method] -> prints "<http status>\n<body>"
  printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" \
    | curl -sS --max-time 30 -X "${2:-GET}" -K - -w '\n%{http_code}' "$COOLIFY_URL/api/v1/$1"
}
json_get() { # json_get <json> <js expression on j>
  node -e 'try { const j = JSON.parse(process.argv[1]); const v = eval(process.argv[2]); if (v !== undefined && v !== null) console.log(v); } catch {}' "$1" "$2"
}
api_commit() { # api_commit <url> -> full sha or nothing
  local body
  body="$(curl -fsS --max-time 10 "$1/version" 2>/dev/null)" || return 0
  json_get "$body" 'typeof j.commit === "string" && /^[0-9a-f]{7,40}$/.test(j.commit) ? j.commit : undefined'
}
# During the switch Coolify's proxy sends requests to the old and the new container in
# turn, so one answer with the new commit proves nothing: every one of several must have it.
api_settled_on() { # api_settled_on <sha>
  local _
  for _ in 1 2 3 4 5 6; do same_commit "$(api_commit "$PROD_API")" "$1" || return 1; done
}
same_commit() { [ -n "$1" ] && [ -n "$2" ] && [ "$(git -C "$REPO_DIR" rev-parse "$1^{commit}" 2>/dev/null)" = "$(git -C "$REPO_DIR" rev-parse "$2^{commit}" 2>/dev/null)" ]; }

# --- plan and checks ---------------------------------------------------------------
git -C "$REPO_DIR" fetch --quiet origin main
TARGET="$(git -C "$REPO_DIR" rev-parse origin/main)"
echo "origin/main: $(git -C "$REPO_DIR" log -1 --format='%h %s' "$TARGET")"
echo "apps: $(for a in "${APPS[@]}"; do printf '%s ' "$(app_name "$a")"; done)"

PROD_COMMIT="$(api_commit "$PROD_API")"
if [ -n "$PROD_COMMIT" ] && git -C "$REPO_DIR" cat-file -e "$PROD_COMMIT^{commit}" 2>/dev/null; then
  echo "production API runs $(git -C "$REPO_DIR" rev-parse --short "$PROD_COMMIT"); API commits it lacks:"
  git -C "$REPO_DIR" log --format='  %h %s' "$PROD_COMMIT..$TARGET" -- "${API_SOURCE_PATHS[@]}"
else
  echo "production API commit unknown (${PROD_COMMIT:-no answer from $PROD_API/version})"
fi

STAGE_COMMIT="$(api_commit "$STAGE_API")"
[ -n "$STAGE_COMMIT" ] || die "cannot read the staging API commit ($STAGE_API/version); deploy by hand if staging is down on purpose"
git -C "$REPO_DIR" cat-file -e "$STAGE_COMMIT^{commit}" 2>/dev/null || die "staging runs $STAGE_COMMIT, which origin does not have"
UNTESTED="$(git -C "$REPO_DIR" log --format='  %h %s' "$STAGE_COMMIT..$TARGET" -- "${API_SOURCE_PATHS[@]}")"
if [ -n "$UNTESTED" ]; then
  echo "staging runs $(git -C "$REPO_DIR" rev-parse --short "$STAGE_COMMIT") and lacks these API commits:" >&2
  printf '%s\n' "$UNTESTED" >&2
  die "wait for the staging deploy to finish, then run again"
fi
echo "staging runs $(git -C "$REPO_DIR" rev-parse --short "$STAGE_COMMIT"): no untested API commits"

# Check the token against Coolify without deploying anything.
resp="$(coolify version)" || die "cannot reach $COOLIFY_URL"
code="${resp##*$'\n'}"
case "$code" in
  200 | 403) ;; # 403: the deploy-only token may not read the version; it was accepted
  401) die "Coolify rejected the token (401); create a new one, see docs/runbook.md, Secrets" ;;
  *) die "unexpected answer from Coolify ($code)" ;;
esac

if [ "$DRY_RUN" = 1 ]; then
  echo "dry run: nothing deployed"
  exit 0
fi

# --- deploy ------------------------------------------------------------------------
# Waits for the deployment. With a "read" permission the token can poll the deployment
# itself; a deploy-only token (403) falls back to the API's /version for the API and
# cannot follow the web app and website.
wait_for() { # wait_for <app> <deployment uuid>
  local app="$1" deployment="$2" deadline=$(( $(date +%s) + TIMEOUT_SECONDS )) resp code status="" can_poll=1 commit finished=0
  while [ "$(date +%s)" -lt "$deadline" ]; do
    sleep "$POLL_SECONDS"
    if [ "$can_poll" = 1 ] && [ -n "$deployment" ]; then
      resp="$(coolify "deployments/$deployment" || true)"
      code="${resp##*$'\n'}"
      if [ "$code" = 200 ]; then
        status="$(json_get "${resp%$'\n'*}" 'j.status')"
        case "$status" in
          finished)
            echo "  $(app_name "$app"): finished"
            if [ "$app" != api ]; then return 0; fi
            finished=$((finished + 1)) ;;
          failed | cancelled*) die "$(app_name "$app") deployment $status; read the deployment log in Coolify" ;;
          *) echo "  $(app_name "$app"): ${status:-unknown}"; continue ;;
        esac
      else
        can_poll=0
        [ "$app" = api ] || { echo "  $(app_name "$app"): deployment queued; the token cannot follow it (no read permission), check Coolify"; return 0; }
      fi
    fi
    if [ "$app" = api ]; then
      commit="$(api_commit "$PROD_API")"
      if same_commit "$commit" "$TARGET" && api_settled_on "$TARGET"; then echo "  $PROD_API/version: $(git -C "$REPO_DIR" rev-parse --short "$commit") (old container gone)"; return 0; fi
      if [ "$finished" -ge 2 ]; then die "deployment finished but $PROD_API/version reports ${commit:-nothing}, not $(git -C "$REPO_DIR" rev-parse --short "$TARGET"); Coolify likely kept the old container (see docs/runbook.md, Deploys)"; fi
      echo "  $(app_name api): waiting, /version reports ${commit:0:7}"
    fi
  done
  die "$(app_name "$app"): no result after $((TIMEOUT_SECONDS / 60)) minutes; check the deployment in Coolify"
}

for app in "${APPS[@]}"; do
  echo "deploying $(app_name "$app")"
  resp="$(coolify "deploy?uuid=$(app_uuid "$app")&force=false" POST)" || die "cannot reach $COOLIFY_URL"
  code="${resp##*$'\n'}"
  body="${resp%$'\n'*}"
  [ "$code" = 200 ] || die "Coolify answered $code: $(json_get "$body" 'j.message')"
  deployment="$(json_get "$body" '(j.deployments || [])[0]?.deployment_uuid')"
  [ -n "$deployment" ] || die "Coolify queued no deployment for $(app_name "$app"): $body"
  queued="$(json_get "$body" '(j.deployments || [])[0]?.message')"
  # The message names the application; a wrong uuid in the config deploys another app.
  [[ "$queued" == *"$(app_name "$app")"* ]] || die "expected $(app_name "$app") but Coolify answered '$queued'; fix the uuids in $CONFIG"
  echo "  $queued (deployment $deployment)"
  wait_for "$app" "$deployment"
done
echo "done"
