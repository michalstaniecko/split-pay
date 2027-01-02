# Receipt photos are checked by a vision model, and an admin decides

A receipt photo should show a receipt, but nothing stopped people from adding anything else, and unsuitable photos were found only when a member reported them. Receipt reading ([ADR-0036](./0036-receipt-reading-with-ovhcloud-ai-endpoints.md)) already gives the API a vision model.

- **Every receipt photo newly attached to an entry is checked**, by a job that runs every few seconds. The job works from the database, so a restart loses nothing and saving an expense never waits for the provider. Uploads that no entry uses are not sent anywhere.
- **The model sees a small copy**: at most 768 px on the longer side, made by the API from the stored photo. It is enough to recognise a receipt, costs little and shares less. The phone can't be trusted to send the copy, and older app versions would not.
- **The model only flags.** Anything about a cost passes (bills, tickets, payment slips, screenshots), and so does a doubtful photo: a false alarm bothers a user and an admin, a missed photo can still be reported. A photo that could not be checked is never flagged.
- **A flag is a report** in `content_reports` ([ADR-0032](./0032-member-removal-is-not-a-ban-one-content-reports-table.md)) with the reason `not_receipt` and no reporter. Admins get one queue, and deleting, dismissing, blocking and the action log work as for other reports.
- **The photo stays visible** until an admin deletes it. The person who added it sees that it waits for a moderator; the group is not told, since the model may be wrong. Dismissing the report clears the notice.
- **The app asks for consent before the first receipt photo** on a device, naming OVHcloud and the AI model, because the photo is sent without a further tap; App Store guideline 5.1.2(i) requires permission for sharing personal data with third-party AI. Without consent no receipt photo can be added.
- **No daily limit of its own**: the upload limits already bound it, and `receipt_checks` records the tokens for the admin panel.

## Considered Options

- **Checking during the upload and refusing the photo**: rejected. It makes adding an expense wait for the provider, and a wrong answer would block a real receipt.
- **Hiding a flagged photo until an admin decides**: rejected, for the same reason.
- **A classifier on the phone**: rejected. It can be bypassed and needs a native module per platform.
- **A state on the photo instead of a report**: rejected. It would need a second admin queue and its own actions.

## Consequences

- App versions before 1.2.0 don't ask for consent, but their photos are checked too; the privacy policy covers it.
- Avatars are not checked: they aren't supposed to be receipts.
- The check is not a scan for illegal content; PhotoDNA stays a separate step (SPEC).
