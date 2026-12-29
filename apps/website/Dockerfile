# The website (landing and legal pages, ADR-0024), built from the repo root:
#   docker build -f apps/website/Dockerfile --build-arg SITE_URL=https://tabwick.app .
#   docker run -p 8080:8080 -e SPA_URL=http://<web app>:8080 <image>
# Pages are static, so SITE_URL and the store URLs are build args (Coolify: "Build
# Variable"). Runtime env only feeds the proxy to the web app (docker/entrypoint.sh,
# docs/runbook.md "Website").
FROM node:26-alpine AS build
RUN npm install -g pnpm@12.23.0
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @split-pay/website...
# The public origin, for canonical, hreflang and Open Graph URLs; required.
ARG SITE_URL
# Optional: a store shows as coming soon while its URL is unset.
ARG APP_STORE_URL
ARG PLAY_STORE_URL
WORKDIR /repo/apps/website
RUN test -n "$SITE_URL" || { echo "SITE_URL build arg is required (e.g. https://tabwick.app)" >&2; exit 1; }
RUN pnpm build

FROM caddy:2-alpine AS runtime
COPY apps/website/docker/Caddyfile /etc/caddy/Caddyfile
COPY apps/website/docker/entrypoint.sh /usr/local/bin/website-entrypoint
COPY --from=build /repo/apps/website/dist /srv/website
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:8080/" > /dev/null || exit 1
ENTRYPOINT ["/bin/sh", "/usr/local/bin/website-entrypoint"]
