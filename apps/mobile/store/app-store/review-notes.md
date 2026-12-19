# App Review notes

Answers to App Review's Guideline 2.1 "Information Needed" request (1.0.0, December 2026). Paste the block below both as the reply in App Store Connect and into **App Review Information → Notes**, so later submissions carry it. The Notes field holds 4000 characters; the block stays under that.

The demo account's email and code go only into **App Review Information → Sign-in required** (user name = `REVIEW_ACCOUNT_EMAIL`, password = `REVIEW_ACCOUNT_OTP`, see `docs/runbook.md` → *Store reviewer account*). Never put the code in this file or in the Notes field.

Attach the screen recording to the reply; its script is under *Screen recording*.

## Notes (paste as is)

```text
1. SCREEN RECORDING
Attached: recorded on an iPhone running the latest iOS. It starts at app launch and shows sign-in with the demo account, creating a group, adding members and expenses, a receipt photo, settle-up, reporting an entry, a person, a group and a photo, removing a member from a group, leaving a group and deleting the account.

2. PURPOSE AND AUDIENCE
Tabwick splits shared expenses between friends: a dinner, a shared flat or a multi-day trip. Each member adds what they paid; the app splits it (equally, by amounts, by shares, by days present on a trip) and computes the fewest transfers to settle up. Audience: adults and teens who share costs with friends, flatmates or travel companions. It replaces spreadsheets and mental arithmetic.

3. HOW TO USE IT
No login is needed to try the core features: tap "Continue without an account" and create a local group (stored only on the device).
Shared groups need an account. Sign-in is by email and a one-time code, no passwords:
- Tap "Sign in", enter the demo email from the Sign-in Information section, tap "Send code".
- Enter the 6-digit code given as the password in the Sign-in Information section. No email is sent for the demo account; the code is fixed.
Then:
- On the group list, start a new item and pick "New group"; add members without an account (friends who don't use the app).
- Type an amount and a description in the group conversation and send: the expense is split. The full-form button next to the input opens the full form (payers, split modes, currency, category, receipt photo).
- Group info (tap the group name) shows balances, settle-up, stats, history, the group link, "Leave group", archive and delete.
- Report content (all user-generated content can be reported in the app): open an entry and tap "Report entry"; in Group info open a member and tap "Report person"; in Group info tap "Report group"; open a receipt photo or an avatar and tap "Report". Reports go to our moderators, who hide the content and block accounts. The reported user is not notified.
- Block an abusive user: in Group info open the member and tap "Remove from group". They lose access to the group and its notifications at once; revoking the group link keeps them out. Users can also leave a group ("Leave group").
- Delete the account: Profile (avatar in the top bar) > "Delete account". It deletes the account in the app, with no email or support contact needed. The demo account can be deleted; the next sign-in creates a fresh one.

4. EXTERNAL SERVICES
- Our own API on a Hetzner server (self-hosted with Coolify), PostgreSQL; sign-in via Better Auth (self-hosted, email one-time codes).
- Zoho ZeptoMail: sends sign-in code emails.
- Cloudflare R2: stores receipt photos and avatars (EU jurisdiction).
- European Central Bank: daily exchange rates.
- Expo Push Notifications (APNs / FCM): notifications about group activity.
- Google AdMob with Google UMP: one banner ad on the group list, with consent and the ATT prompt handled by UMP.
- Sentry: crash reports, without personal data.
No AI services and no payment processors.

5. REGIONAL DIFFERENCES
None. The app works the same in every region, in English and Polish. Only the ad consent form depends on the region, as Google UMP requires (e.g. EEA/UK).

6. REGULATED INDUSTRY
Not applicable. Tabwick does not move money, hold funds or offer financial services; it only records expenses that users enter and computes who owes whom. Users pay each other outside the app. No protected third-party material.

7. IN-APP PURCHASES
None. Everything is free; the app shows ads.
```

## Screen recording

On a physical iPhone on the latest iOS, the submitted build (1.0.0, build 14) freshly installed. Control Center → Screen Recording; one take, a few minutes, no cuts. Prepare a second account on another phone (or simulator) to join the group in step 5.

1. Launch the app from the home screen; the recording must start here.
2. Ad consent / ATT prompts if they appear: answer them on camera.
3. **Sign in** → demo email → **Send code** → demo code.
4. Create a group; add one member without an account.
5. Show the group link / QR code; the second account joins through it (off camera is fine, the member appears in the group).
6. Add an expense from the conversation input; then one from the full form with a receipt photo and a non-equal split.
7. Group info: balances, settle-up, record a settlement; show stats and history.
8. Reporting (Guideline 1.2), each one sent:
   - open an entry → **Report entry**,
   - Group info → the second account's member → **More** → **Report person**,
   - Group info → **Report group**,
   - open the receipt photo → **Report**.
9. Blocking: Group info → the second account's member → **Remove from group** → confirm. Optionally revoke the group link.
10. **Leave group** (balance must be zero) or delete the group.
11. Profile (avatar in the top bar) → **Delete account** → confirm; the app returns to the start screen.
12. Optional: **Continue without an account** and create a local group.
