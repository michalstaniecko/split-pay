#!/bin/sh
# Usage: ios-all.sh <udid> <outdir> [detent] — takes all 8 iOS store screenshots (see HOW-TO.md).
U=$1; O=$2; DT=${3:+detent=$3}; D=$(dirname "$0"); . "$D/nav.sh"; mkdir -p "$O"
L=9b0ee42a-fd75-4d9e-a128-9aad345725f9; F=1acd52dd-a3f3-47e4-a315-0f985103d938
AIRBNB=3f9059ba-35c4-4e17-bf09-fff028369916; SAM=d1f6475b-48f6-48d3-8f55-92a210ef54c0
shot() { sh "$D/ios-shot.sh" "$U" "$O/$1.png"; }
nav $U tabwick://; shot 01-inbox
nav $U tabwick://groups/$L; shot 02-conversation
nav $U tabwick://groups/$L "tabwick://groups/$L/expense-form?amount=86.40&title=Seafood%20lunch%20in%20Cascais&scroll=365"; shot 03-expense-form
nav $U tabwick://groups/$L tabwick://groups/$L/balances; shot 04-balances
nav $U tabwick://groups/$L "tabwick://groups/$L/settle?expenseId=$AIRBNB&from=$SAM&$DT"; shot 05-settle
nav $U tabwick://groups/$L "tabwick://groups/$L/entries/$AIRBNB?$DT"; shot 06-entry-detail
nav $U tabwick://groups/$L tabwick://groups/$L/stats; shot 07-stats
xcrun simctl ui $U appearance dark; nav $U "tabwick://groups/$F?theme=fresh-dark"; nav $U tabwick://groups/$F; shot 08-conversation-dark
xcrun simctl ui $U appearance light; xcrun simctl openurl $U "tabwick://?theme=fresh-light"; sleep 2
