#!/bin/sh
# Checks the environment, then starts Caddy (apps/website/docker/Caddyfile).
#
#   SPA_URL  internal URL of the web app service (apps/mobile/Dockerfile), e.g.
#            http://<container name>:8080; required
set -eu

if [ -z "${SPA_URL:-}" ]; then
  echo "website: SPA_URL is required (internal URL of the web app, e.g. http://web:8080)" >&2
  exit 1
fi
# Caddy's reverse_proxy takes an origin only: drop a trailing slash.
SPA_URL="${SPA_URL%/}"
export SPA_URL

exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
