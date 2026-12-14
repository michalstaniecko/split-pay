# Sign-in code limits: per email in Postgres, per IP from the last proxy hop

A sign-in code is 6 digits, valid for `OTP_EXPIRES_IN_SECONDS`, with 3 attempts. Before #164 nothing capped how many codes one email could get: from many IPs an attacker could flood any mailbox (spending ZeptoMail quota and sender reputation) and keep guessing at an admin's codes, 3 tries per fresh code. Better Auth's own limit is per IP, in memory, and keyed on `X-Forwarded-For`.

Three limits now apply, and the code request is refused with the same `429 {"code":"TOO_MANY_REQUESTS"}` for any email, so it reveals nothing about the account:

| Limit | Where | Storage |
| --- | --- | --- |
| **5 codes per email per hour**, any IP. The window starts at the first code; refused requests count but do not extend it. Shared by every code-sending endpoint (`/email-otp/send-verification-otp`, `/email-otp/request-password-reset`, `/forget-password/email-otp`) | `sign-in-code-cap.ts`, a Better Auth plugin `before` hook, so a refused request creates no code: the code the user already has stays valid and no fresh attempts are given | Postgres `sign_in_code_sends`: an HMAC-SHA256 of the email keyed with `BETTER_AUTH_SECRET`, never the email itself; ended windows are deleted on the next request |
| **5 code requests per IP per 10 minutes** (`/email-otp/send-verification-otp`) | `rateLimit.customRules` in `auth.ts` | Better Auth's memory store |
| **10 sign-in attempts per IP per 10 minutes** (`/sign-in/email-otp`) | same | same |

Other Better Auth paths keep its 1.7.27 defaults: 100 per 10 s, `/sign-in*` 3 per 10 s, and 3 per 60 s for the other email-OTP endpoints (`better-auth/dist/api/rate-limiter/index.mjs`, `plugins/email-otp/index.mjs`). The per-IP limits are on only with `NODE_ENV=production`, which the API image sets.

So one email gets at most 5 codes, 15 guesses, per hour: about 1 in 67,000 per hour against a 1-in-10⁶ code, and a full day of guessing succeeds with a chance of about 1 in 2,800.

**The client IP** is the rightmost `X-Forwarded-For` entry. Traefik, the only proxy in front of the API ([ADR-0012](./0012-self-hosting-on-coolify.md); DNS points straight at the VPS), appends the address it saw after whatever the client sent. `advanced.ipAddress.trustedProxies` makes Better Auth read the chain from the right, so a client-supplied value cannot change the key whether or not Traefik strips it. Loopback is listed only to turn that mode on. `X-Real-Ip` is not used: Traefik keeps a client-supplied one when it trusts forwarded headers.

## Considered Options

- **Per-email cap inside `sendVerificationOTP`**: rejected. Better Auth has already stored a new code by then, so a refused request would replace the user's code and hand an attacker 3 new attempts without any email.
- **Per-email cap in memory**: rejected. A restart or deploy would reset it, and the Postgres upsert is one query per code request.
- **Better Auth's database rate-limit storage for the per-IP limits**: not needed with one API instance; a restart forgets at most 10 minutes. Revisit with a second instance.
- **Better Auth's default `X-Forwarded-For` handling** (one value only): a spoofed value makes the chain two entries long, which Better Auth then drops, putting every such client in one shared bucket.

## Consequences

- A second proxy in front of Traefik (e.g. Cloudflare's orange cloud) makes its address the rightmost hop: list its ranges in `trustedProxies` or everyone shares a few buckets.
- People behind one carrier NAT share the per-IP limits; the app shows its generic "could not send the code" error for a 429.
- The cap keys on the exact email, so `+` aliases and Gmail dots count separately; the per-IP limit still applies to them.
- The store reviewer account (#120) is capped like any other email.
- Anyone who knows an email can lock it out of new sign-ins: 5 code requests (one IP's 10-minute allowance) use up its hour, and repeating that every hour keeps it locked. Existing sessions are unaffected, and the victim gets at most 5 code emails an hour. We accept this: guessing codes and flooding mailboxes are worse, and no per-email cap avoids it. An operator can clear one email's counter (runbook → *Sign-in code limits*).
