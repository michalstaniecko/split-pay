---
title: Privacy policy
description: How Tabwick handles your data, who processes it, how long we keep it and how to delete your account.
updated: 2027-01-02
---

This policy explains how the Tabwick app (iOS, Android and the group preview on the web) and the website tabwick.app handle personal data. Tabwick is published by iHumbak. To delete your account, go straight to [Deleting your account](#delete-account). The rules for using the app are in the [terms of service](/terms).

## Who we are

The controller of your personal data is iHumbak.website Michal Staniecko, ul. Barona, 43-100 Tychy, Poland, VAT PL6462645510. For anything about your data, write to [privacy@tabwick.app](mailto:privacy@tabwick.app).

## What data we process

**Account.** Your email address, the name you show in groups and, if you add one, an avatar. You sign in with a one-time code that we send to your email; there are no passwords. For each signed-in device we keep a session: a session token, the IP address and the user agent (app and device type) from which you signed in.

**Group content.** Everything you and other members add to a group: the group's name, dates and settings, members and their names, attendance, expenses, incomes, settlements, categories, amounts and currencies, and the change history (including earlier names of members, so a change can be undone). Members without an account are added by others under a name they choose; that name is the only data we hold about them.

**Receipt photos and avatars.** A photo you attach to an entry, and your avatar. The app shrinks each photo and removes its EXIF metadata, including GPS location, on your device before uploading it.

**Checking receipt photos.** When you attach a receipt photo to an entry, we send a small copy of it (at most 768 pixels on the longer side) to OVHcloud, where an AI model checks whether it shows a receipt. We do not send your name, your email address or the names of group members. The app asks for your permission before you add your first photo; without it you can use everything except receipt photos. If the photo does not look like a receipt, it goes to our administrator, and you see a note about it next to the photo. The photo stays visible to your group until the administrator decides; only a person can remove it. We store the photo's identifier, the time and result of the check, the model name and usage (number of tokens).

**Receipt reading.** If you tap **Read the amounts** on a receipt photo, we send that photo in full size, the app language and the currency of the entry to OVHcloud, where an AI model reads the items, their prices and their place on the photo. We do not send your name, your email address or the names of group members, but the photo shows everything printed on the receipt, such as the shop, the date or the last digits of a card. The photo is not read until you tap, and you can always type the amounts in yourself. The items that were read are shown on your device and are not stored on our server; the expense keeps only the amount per person. We store when and from which account a reading was requested, whether it succeeded, and the model name and usage (number of tokens), to apply the daily limits, detect abuse and control costs.

**Premium access.** Whether you have it and why (free trial, purchase or a grant by an administrator), which product you bought, and when the access started and ends. When you open the **Tabwick Premium** screen, the app connects to RevenueCat, which tracks purchases for us: it gets the internal ID of your account, your IP address, information about the device and app, and the purchases made with your App Store or Google Play account in Tabwick. We do not send it your name or email address. Apple or Google takes the payment; we never see your card details.

**Payout details.** If you enter them in your Profile: a bank account number and a BLIK phone number.

**Pinned people.** If you pin someone on the **People** screen, to see your balance with them across the groups you share: which user you pinned and when. Only you see it in the app; the person you pinned is not notified.

**Notifications.** If you allow push notifications: your device's push token, its platform (iOS or Android) and the app language, plus your notification settings.

**Reports and moderation.** If you report a photo, an entry, a member or a group: the reason, any details you write, who reported it, which account added the content, and for text a copy of what was reported (an entry's title, a member's name, or a group's name and emoji) as it was at that moment. If an account is blocked: its email address, the reason, which administrator blocked it and when. Every action of our administrators (removing a photo, removing reported text from an entry, member or group, dismissing a report, blocking or unblocking an account, granting or removing ad-free or premium access) is recorded in an action log: which administrator, what they did, to which account, photo or report, and the details, such as the reason for a block, the removed text or the email address of the account concerned. When an administrator removes reported text, it is also removed from the group's change history.

**Feedback.** If you send feedback from your Profile: its kind and text, your account, the app version and platform, and when you sent it. An administrator can publish the text as an issue in the app's repository on GitHub, where anyone can read it. We add the app version and platform to it, but not your name or email address. Please don't put personal data in it.

**Error reports.** When the app or the server fails, an error report with technical details (app version, device and system type, the failing request) and your account's internal ID, but not your email, name or IP address.

**On your device.** The app keeps your session token in the system's secure storage and a copy of your groups in a local database, so it also works offline. **Local groups**, created without an account, stay only on your device and never reach our servers.

**Device permissions.** The app asks for the camera and photo library only when you take or pick a receipt photo or avatar.

**Ads.** The iOS and Android apps show ads from Google AdMob. To show them, Google processes device identifiers (the advertising ID on Android; on iOS the IDFA, only if you allow tracking when the system asks), your IP address, device and app information (such as the device model, system version and app version) and ad interaction data (which ads were shown and whether you tapped them). People using the app without an account see ads, and so do signed-in users unless their account is ad-free or has premium access. Those users see no ads, and the group preview on the web shows none. We do not pass your email address, name or group content to Google.

We do not use analytics and we do not sell your data. Apart from the ads described above, there is no tracking.

## Who can see your data

- **Members of your groups** see the group's content, the names and avatars of its members, receipt photos, and the payout details of users in groups they share with you (so they know where to send money).
- **Anyone holding a group link** can open the group preview on the web: the group's name, members' names, balances, the settle-up and the list of entries with amounts. The preview shows no photos, email addresses or payout details. Group links can be forwarded, so share them only with people you trust; any member can revoke the link.
- **Link previews.** When a group link is pasted into a messenger, the preview shows the group's name and number of members.
- **Our administrator** sees receipt photos that the AI model did not recognise as a receipt, and the reported content when handling a report (the photo, or the copy of the reported text and the content in its group), the blocked accounts and the action log. They also see the feedback you send, with your email address.
- **Anyone** can read feedback that our administrator has published on GitHub, without your name and email address.

## Why we process it

| Purpose | Data | Legal basis (GDPR) |
|---|---|---|
| Providing the app: account, sign-in, groups, balances, sync, notifications | Account, group content, photos, payout details, pinned people, sessions, push tokens | Art. 6(1)(b): performance of the contract (the [terms of service](/terms)) |
| Reading the items from a receipt photo, when you ask for it | The receipt photo, app language, currency | Art. 6(1)(b): performance of the contract (the [terms of service](/terms)) |
| The free trial, the purchase of premium access and restoring it | Premium access, purchases | Art. 6(1)(b): performance of the contract (the [terms of service](/terms)) |
| Checking that receipt photos show receipts, and review by an administrator | A small copy of the receipt photo, the account that added it, time and result of the check | Art. 6(1)(f): our legitimate interest in keeping unsuitable photos out of the service |
| Limits on receipt readings, detecting abuse and controlling costs | Account, time, result and usage of readings | Art. 6(1)(f): our legitimate interest in protecting the service from abuse and excessive costs |
| Security of the service, preventing abuse, fixing errors | Sessions (IP address, user agent), error reports | Art. 6(1)(f): our legitimate interest in a secure and working service |
| Handling reports of illegal content and moderation | Reports with copies of the reported text, reported photos, account blocks | Art. 6(1)(c): legal obligation under the Digital Services Act; Art. 6(1)(f): keeping the service safe |
| Improving the app based on feedback | Feedback, the account that sent it, app version and platform | Art. 6(1)(f): our legitimate interest in improving the service |
| Keeping a blocked user out, also after they delete their account | Email address of a blocked account, the reason and date of the block | Art. 6(1)(f): our legitimate interest in preventing abuse of the service |
| Accountability of moderation and security of the service | Administrator action log | Art. 6(1)(f): our legitimate interest in a secure service and in being able to check and explain moderation decisions |
| Backups | All data in the database | Art. 6(1)(f): protecting data against loss |
| Answering your requests and defending claims | Correspondence | Art. 6(1)(c) and (f) |
| Showing personalised ads in the apps, and storing or reading identifiers on your device | Ad data (see *Ads* above) | Art. 6(1)(a): your consent |
| Showing non-personalised ads in the apps | IP address, device and app information, ad interaction data | Art. 6(1)(f): legitimate interest in funding a free app, as Google describes |

**Ad consent.** Personalised ads, and storing or reading identifiers on your device, rely on your consent. In the EEA, the UK and wherever the law requires it, the app asks for it through Google's consent form. You can change your choice at any time under **Ad privacy settings**: in **Profile**, or in **Settings** (the gear in the inbox header) when you use the app without an account. Withdrawing consent does not affect the lawfulness of processing before it. Without consent, Google may still show non-personalised ads on the basis of legitimate interest, as Google describes in its policies.

Giving us your email is required to create an account. Everything else is optional; without it some features won't work (for example, you can't use payout details or receipt photos without entering them).

## Who processes it for us

We use the following providers, bound by data processing agreements:

| Provider | What for | Where |
|---|---|---|
| Hetzner Online GmbH (Germany) | Server and database hosting | Falkenstein, Germany (EU) |
| Cloudflare, Inc. (USA) — R2 | Storage of receipt photos, avatars and database backups | Buckets in the EU jurisdiction |
| OVHcloud (OVH SAS, France) — AI Endpoints | Checking that a receipt photo shows a receipt; reading its items, only when you ask for it | Gravelines, France (EU) |
| RevenueCat, Inc. (USA) | Tracking purchases of premium access, only when you open the premium screen | USA |
| Zoho Corporation — ZeptoMail | Sending sign-in code emails | EU data centre |
| Functional Software, Inc. (USA) — Sentry | Error reports | EU region (Germany) |
| Expo (650 Industries, Inc., USA) | Delivering push notifications, via Apple Push Notification service and Firebase Cloud Messaging (Google) | USA |

**Ads.** Google Ireland Limited (Ireland) and Google LLC (USA) provide AdMob. For ads, Google is an independent controller, not our processor: it decides how it uses ad data under its own [privacy policy](https://policies.google.com/privacy). Google explains this in [How Google uses information from sites or apps that use our services](https://policies.google.com/technologies/partner-sites). Google LLC is certified under the [EU–US Data Privacy Framework](https://www.dataprivacyframework.gov/).

Exchange rates come from the European Central Bank through Frankfurter; we send it no personal data.

**Receipt photos and AI.** OVHcloud states that it does not store or share the data sent to its AI models during or after use.

**Transfers outside the EU.** Cloudflare and Sentry are US companies; our data is stored in the EU, but the company may access it from the US. RevenueCat processes purchase data in the US. Expo, Apple and Google process push tokens and notification text in the US, and Google may process ad data there. These transfers are covered by the EU–US Data Privacy Framework where the provider is certified, and otherwise by the European Commission's standard contractual clauses in the provider's data processing agreement (for Cloudflare: the Cloudflare DPA). You can ask us for a copy of the safeguards.

## How long we keep it

- **Account data** (email, name, avatar, payout details, sessions, push tokens, notification settings): until you delete your account. A session ends when you sign out or it expires.
- **Pinned people:** until you unpin them, or until your account or theirs is deleted.
- **Group content:** as long as the group exists. Deleting a group is permanent. Group content stays after you leave a group, another member removes you from it, or you delete your account, because other members' balances depend on it (see [Deleting your account](#delete-account)).
- **Receipt photos:** deleted 365 days after the group is archived. Photos of deleted groups, and uploads never attached to an entry or set as an avatar within a day, are removed by a daily job.
- **Premium access** (trial, purchase, grant): until you delete your account. We then ask RevenueCat to delete its data about you too. Apple and Google keep their own records of the purchase.
- **Receipt photo checks:** the time, result and usage are deleted after 12 months; the link to the photo goes when the photo is deleted. OVHcloud gets only the copy, and we do not keep it.
- **Receipt readings:** the items that were read are not stored on our server. Which account a reading came from is deleted after 30 days, or with your account. The time, result and usage, no longer linked to an account, are deleted after 12 months.
- **Avatars:** deleted with your account or when you replace them.
- **Reports:** kept, with the copy of the reported text, as the record of the moderation decision; when the reporter's or reported user's account is deleted, the link to that account is removed.
- **Feedback:** until you delete your account. Text already published on GitHub stays there; to have it removed, write to us.
- **Account blocks:** as long as the block is active, also after the account is deleted (see [Deleting your account](#delete-account)). When we lift a block, we delete it together with the email address.
- **Administrator action log:** 12 months from each entry; older entries are deleted by a daily job.
- **Database backups:** kept for 7 days, then overwritten.
- **Server logs:** kept for 14 days.
- **Error reports:** kept by Sentry for at most 90 days.
- **Ad data:** kept by Google under its own policy. Tabwick does not receive it.

<h2 id="delete-account">Deleting your account</h2>

You can delete your Tabwick account at any time, in the app or without it.

**In the app**

1. On the main screen, tap your avatar in the top bar to open **Profile**.
2. Scroll to the bottom and pick one of the options:
   - **Delete account**, or
   - **Delete account and my name from groups**.
3. Confirm. Deletion happens immediately and cannot be undone.

If your account is blocked, the **Account blocked** screen also lets you delete it.

**Without the app**

Email [privacy@tabwick.app](mailto:privacy@tabwick.app) **from the email address of your account**, with the subject "Delete my account" and the option you want (with or without your name). The address you write from confirms that the account is yours; if you can't write from it, we may ask for another way to confirm. We delete the account within 30 days, usually much sooner, and confirm by email.

**What is deleted** (both options): your email address (unless your account is blocked, see below), sign-in data, avatar (including the file), sessions, pending sign-in codes, payout details, push tokens, notification settings, premium access, the people you pinned and other users' pins of you.

**What stays:** in each of your groups you remain as a **member without an account**, so the expenses, settlements, balances and receipt photos you added stay in place and the other members' balances remain correct. With **Delete account** the member keeps your current name, so your friends still know who it is. With **Delete account and my name from groups** your name is also removed from members, claims and the change history, and everyone sees "Deleted user" instead. Like any member without an account, that member can later be renamed or claimed by someone in the group.

**Retention after deletion:** receipt photos follow the rule above (365 days after the group is archived, or sooner if the group is deleted). Two moderation records may keep your email address after deletion, on the basis of our legitimate interest (Art. 6(1)(f) GDPR):

- **If your account is blocked**, we keep the block: your email address, the reason, which administrator blocked it and when. This stops a blocked user from returning by deleting the account and signing up again: a new account with the same email address starts out blocked. We keep the block for as long as it is active and delete it, with the email address, when we lift it. You can contest a block as described in the [terms of service](/terms).
- **The administrator action log** keeps entries about actions concerning your account (for example a block, an unblock, or a grant of ad-free or premium access, with your email address), for 12 months from each entry. Then they are deleted automatically.

Copies in database backups disappear when the backups expire, at most 7 days after deletion. Local groups on your device are not affected; they disappear when you delete the app.

## Your rights

Under the GDPR you have the right to:

- access your data and get a copy of it;
- correct it (you can change your name and payout details in the app yourself);
- have it deleted, see [Deleting your account](#delete-account);
- restrict processing;
- data portability, for data you gave us under the contract;
- object to processing based on our legitimate interest;
- withdraw your consent at any time (for ads: under **Ad privacy settings** in the app).

To use these rights, write to [privacy@tabwick.app](mailto:privacy@tabwick.app). We answer within one month. You also have the right to lodge a complaint with a supervisory authority; in Poland that is the President of the Personal Data Protection Office (Prezes Urzędu Ochrony Danych Osobowych, ul. Stawki 2, 00-193 Warsaw, [uodo.gov.pl](https://uodo.gov.pl)).

## Children

Tabwick is for people aged 16 and over. Younger people may use it only with the consent of a parent or legal guardian. If you believe a child has given us data without that consent, write to us and we will delete it.

## Security

Connections to our servers are encrypted (HTTPS). Photos are stored in a private bucket and shown only to group members through short-lived signed links. Group links are random and can be revoked. Each account has its own sessions, and signing out removes the session from our server.

## The website

tabwick.app does not use cookies, analytics or third-party scripts. Our server receives the usual technical data of every web request (IP address, browser type), which we use only to serve the page and keep it secure.

## Changes to this policy

We will publish any changes on this page and update the date at the top. For significant changes we will also let you know in the app or by email before they take effect.

## Contact

Questions about your data: [privacy@tabwick.app](mailto:privacy@tabwick.app).
