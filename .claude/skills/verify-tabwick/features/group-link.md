# Share a group link and join

A member shares an invite link (`<web URL>/g/<token>`). Another user opens it in the app, signs in if needed, and joins as a new person or claims an existing member.

## Sub-features

- `link-share` shows the `Invite to “<name>”` sheet with a QR code, `Copy link` and `Send invite`.
- `link-join-new`: `Join as a new person`.
- `link-claim`: `Are you one of them?` → tap a member name.
- `link-signed-out`: a link opened while signed out goes to sign-in with `Sign in to join the group.`, then to the join screen.
- `link-invalid`: a bad token shows `This group link is no longer valid. Ask someone in the group for a new one.` with `Try again` and `Back`.

## How to get to it (user POV)

- Conversation header share icon, labelled `Invite to group`. It is shown for synced, non-archived groups only.
- The `Add people to “<name>”` sheet → `Invite with a link`.
- Receiving a link: opening `tabwick://g/<token>` or `http://localhost:8091/g/<token>`.

## Driving it with Maestro

Preconditions:

- The group `Verify trip` exists.
- A second account, such as `friend@example.com`, signs in using `verify-tabwick otp friend@example.com`.

Steps:

- **Share.** `tapOn: "Invite to group"`. The sheet shows the link text `http://localhost:8091/g/<token>`. Read the token with `copyTextFrom`, or query `select token from group_links`.
- **Switch user.** Run `verify-tabwick flow` on a flow that signs in as the friend. It reinstalls the app.
- **Join.** `openLink: tabwick://g/<token>`. The `Join group` screen shows the member count. `tapOn: "Join as a new person"` opens the Conversation of `Verify trip`.
- **Proof.** Take a screenshot of the join screen and of the Conversation as the friend. Then query:

  ```sh
  psql … -c "select count(*) from members where group_id=(select id from groups where name='Verify trip')"
  ```

  The count went up by one.

## Gotchas

- `Send invite` opens the iOS share sheet, which is system UI. Maestro can see it, but proving delivery is out of scope.
- On native, `/g/<token>` is the join screen. The read-only preview exists only on the web, which is not covered by this skill.
- Not proven yet. Write `flows/group-link.yaml` and run it once before relying on these labels.
