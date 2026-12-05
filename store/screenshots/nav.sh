# nav <udid> <url>... : relaunch app, open each URL in turn
nav() { u=$1; shift; xcrun simctl terminate $u app.kwitz 2>/dev/null; xcrun simctl launch $u app.kwitz >/dev/null; sleep 3; for url in "$@"; do xcrun simctl openurl $u "$url"; sleep 3; done; sleep 2; }
