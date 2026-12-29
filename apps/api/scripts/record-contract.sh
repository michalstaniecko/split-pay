#!/usr/bin/env bash
# Records what a released app version sends to the API and what it got back then
# (ADR-0033), into test/contract/released/<version>/. The recording is made by the
# API and the shared schemas of the release itself, checked out from <git ref>.
#
# Usage: pnpm --filter @split-pay/api contract:record <version> <git ref>
# Needs the test Postgres (pnpm db:up).
set -euo pipefail

version="${1:?version, e.g. 1.1.0}"
ref="${2:?git ref the released build was made from}"

api_dir="$(cd "$(dirname "$0")/.." && pwd)"
commit="$(git -C "$api_dir" rev-parse --verify "$ref^{commit}")"
output_dir="$api_dir/test/contract/released/$version"
if [[ -e "$output_dir" ]]; then
  echo "$output_dir already exists. A recording of a released version is not redone; remove it only if it was wrong." >&2
  exit 1
fi

work_dir="$(mktemp -d)"
release_dir="$work_dir/release"
cleanup() {
  git -C "$api_dir" worktree remove --force "$release_dir" 2>/dev/null || true
  rm -rf "$work_dir"
}
trap cleanup EXIT

git -C "$api_dir" worktree add --detach "$release_dir" "$commit"
(cd "$release_dir" && pnpm install --frozen-lockfile)

rm -rf "$release_dir/apps/api/test/contract"
cp -R "$api_dir/test/contract" "$release_dir/apps/api/test/contract"
cp "$api_dir/vitest.contract-record.config.ts" "$release_dir/apps/api/"

(
  cd "$release_dir/apps/api"
  CONTRACT_VERSION="$version" CONTRACT_COMMIT="$commit" CONTRACT_OUTPUT="$work_dir/exchanges.json" \
    pnpm exec vitest run --config vitest.contract-record.config.ts
)
(cd "$api_dir" && pnpm exec esbuild "$release_dir/packages/shared/src/index.ts" \
  --bundle --format=esm --external:zod --outfile="$work_dir/schemas.mjs")

mkdir -p "$output_dir"
cp "$work_dir/exchanges.json" "$work_dir/schemas.mjs" "$output_dir/"
echo "Recorded $version ($commit) in $output_dir"
