#!/usr/bin/env bash
# Which commit each deployed API runs (GET /version) and which apps/api / packages/shared
# commits on origin/main it still lacks. Read-only: fetches origin, never deploys.
#
#   pnpm deploy:status            # production and staging
#   pnpm deploy:status prod       # one environment (prod | stage)
#
# Exit 0 when every check ran (behind or not), 1 when an API could not be checked.
# Production is deployed with pnpm deploy:prod or by hand in Coolify (docs/runbook.md, Deploys).
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
API_SOURCE_PATHS=(apps/api packages/shared)

# Plain functions, not associative arrays: macOS ships bash 3.2.
api_url() {
  case "$1" in
    prod) echo https://api.tabwick.app ;;
    stage) echo https://api-stage.splitpay.on.ihumbak.website ;;
  esac
}
deploy_hint() {
  case "$1" in
    prod) echo 'pnpm deploy:prod (or Coolify, api-prod-split-pay: Deploy)' ;;
    stage) echo 'staging deploys from main on its own; check the deployment in Coolify' ;;
  esac
}

case "${1:-all}" in
  all) ENVS=(prod stage) ;;
  prod | stage) ENVS=("$1") ;;
  -h | --help) sed -n "2,9p" "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "unknown environment: $1 (use prod, stage or nothing for both)" >&2; exit 2 ;;
esac

git -C "$REPO_DIR" fetch --quiet origin main
MAIN="$(git -C "$REPO_DIR" rev-parse --short origin/main)"
echo "origin/main: $MAIN $(git -C "$REPO_DIR" log -1 --format=%s origin/main)"

status=0
for env in "${ENVS[@]}"; do
  url="$(api_url "$env")"
  echo
  if ! body="$(curl -fsS --max-time 10 "$url/version" 2>&1)"; then
    echo "$env: cannot reach $url/version (${body:-no response})"; status=1; continue
  fi
  commit="$(node -e '
    try { const c = JSON.parse(process.argv[1]).commit; if (typeof c === "string" && /^[0-9a-f]{7,40}$/.test(c)) console.log(c); } catch {}
  ' "$body")"
  if [ -z "$commit" ]; then
    echo "$env: $url/version reports no commit ($body); is SOURCE_COMMIT set in the container?"; status=1; continue
  fi
  if ! git -C "$REPO_DIR" cat-file -e "$commit^{commit}" 2>/dev/null; then
    echo "$env: runs $commit, which origin does not have"; status=1; continue
  fi
  short="$(git -C "$REPO_DIR" rev-parse --short "$commit")"
  pending="$(git -C "$REPO_DIR" log --format='  %h %s' "$commit..origin/main" -- "${API_SOURCE_PATHS[@]}")"
  if [ -z "$pending" ]; then
    echo "$env: up to date, runs $short ($url)"
  else
    echo "$env: runs $short ($url), missing $(printf '%s\n' "$pending" | wc -l | tr -d ' ') API commit(s):"
    printf '%s\n' "$pending"
    echo "  deploy: $(deploy_hint "$env")"
  fi
done
exit "$status"
