# nav <udid> <url>... : relaunch app, open each URL in turn
nav() { u=$1; shift; xcrun simctl terminate $u app.tabwick 2>/dev/null; xcrun simctl launch $u app.tabwick >/dev/null; sleep 3; for url in "$@"; do xcrun simctl openurl $u "$url"; sleep 3; done; sleep 2; }
