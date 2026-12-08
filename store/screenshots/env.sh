# Screenshot-only environment for the API, the seed and the app build (store/README.md).
# Source it from the repo root: `. store/screenshots/env.sh` (Android emulator: `… env.sh android`).
# It turns on EXPO_PUBLIC_SCREENSHOT_MODE: never build a store release from a shell that sourced it.

export STORE_API_PORT="${STORE_API_PORT:-3101}"
export PORT="$STORE_API_PORT"
export DATABASE_URL="postgres://splitpay:splitpay@localhost:5432/splitpay_screenshots"
export BETTER_AUTH_URL="http://localhost:$STORE_API_PORT"
export BETTER_AUTH_SECRET="store-screenshots-only-not-a-real-secret"
# The demo user signs in with a fixed code (the API's store reviewer account, no email).
export REVIEW_ACCOUNT_EMAIL="alex@example.com"
export REVIEW_ACCOUNT_OTP="424242"

export EXPO_PUBLIC_SCREENSHOT_MODE=1
if [ "$1" = android ]; then
  export EXPO_PUBLIC_API_URL="http://10.0.2.2:$STORE_API_PORT"
else
  export EXPO_PUBLIC_API_URL="http://localhost:$STORE_API_PORT"
fi
# Release builds require an https web URL; empty values keep .env* files from adding Sentry.
export EXPO_PUBLIC_WEB_URL="https://tabwick.app"
export EXPO_PUBLIC_SENTRY_DSN=""
export SENTRY_DISABLE_AUTO_UPLOAD=true
