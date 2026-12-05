#!/bin/sh
# Usage: ios-all.sh <udid> <outdir> [detent] — takes all 8 iOS store screenshots (see HOW-TO.md).
U=$1; O=$2; DT=${3:+detent=$3}; D=$(dirname "$0"); . "$D/nav.sh"; mkdir -p "$O"
L=838d9150-a41a-47ed-9ef6-73bcd47d4e2e; F=17c3b859-5c89-4065-bf71-b59c404e9896
AIRBNB=e315f97d-a4fd-4a57-981e-37a0d55f91df; SAM=908c1a35-0d85-43f6-a848-fcbf73f6bc55
shot() { sh "$D/ios-shot.sh" "$U" "$O/$1.png"; }
nav $U kwitz://; shot 01-inbox
nav $U kwitz://groups/$L; shot 02-conversation
nav $U kwitz://groups/$L "kwitz://groups/$L/expense-form?amount=86.40&title=Seafood%20lunch%20in%20Cascais&scroll=365"; shot 03-expense-form
nav $U kwitz://groups/$L kwitz://groups/$L/balances; shot 04-balances
nav $U kwitz://groups/$L "kwitz://groups/$L/settle?expenseId=$AIRBNB&from=$SAM&$DT"; shot 05-settle
nav $U kwitz://groups/$L "kwitz://groups/$L/entries/$AIRBNB?$DT"; shot 06-entry-detail
nav $U kwitz://groups/$L kwitz://groups/$L/stats; shot 07-stats
xcrun simctl ui $U appearance dark; nav $U "kwitz://groups/$F?theme=fresh-dark"; nav $U kwitz://groups/$F; shot 08-conversation-dark
xcrun simctl ui $U appearance light; xcrun simctl openurl $U "kwitz://?theme=fresh-light"; sleep 2
