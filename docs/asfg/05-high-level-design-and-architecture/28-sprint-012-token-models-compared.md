# SPRINT-012: stored tokens or none? Three token models compared

Pablo reconfirmed D2 on 11 December 2026: user OAuth with `drive.file` and the Picker. 06's P2 then proved on dev that the app, acting as the user, creates a Sheet and a History folder that the user owns. Pablo also read outside advice: when the user owns the data and the app keeps nothing, keep tokens in short-lived client memory and let the user re-authenticate, rather than store refresh tokens. 00 asked 05 to compare that with [page 24](24-sprint-012-user-owned-files.md)'s stored token. This page compares three models.

**Status.** ASFG-05's assessment, 11 December 2026, now closed by Pablo's decision below: A. Not reviewed; nothing is built. Google's Identity Services pages were read on 11 December. Team 002's package was read at `asfg/team/002`, uncommitted, and Team 002 was not contacted.

```mermaid
flowchart LR
    subgraph A["A: stored token (page 24)"]
        a1["Server keeps an encrypted<br/>refresh token"] --> a2["Every call,<br/>user present or not"]
    end
    subgraph B["B: browser token only"]
        b1["Browser gets a short token<br/>on a tap"] --> b2["Every call carries it;<br/>none after it expires"]
    end
    subgraph C["C: browser token for Drive moments"]
        c1["Browser token for folder,<br/>copy, upload, close account"] --> c2["Daily taps through the<br/>service account, as today"]
    end
```

*Figure: Where each model gets the right to call Google.*

## Google's facts, read 11 December

The token model issues no refresh token. Every new token needs a user gesture, such as a button press, and opens a pop-up. GIS offers no automatic refresh, and Google's comparison table lists the user as required to be present. Offline use needs the code flow, which Google recommends as the more secure one. With `prompt: ''` consent is asked only the first time, and `login_hint` skips account selection. `google.accounts.oauth2.revoke` takes a valid access token and "revokes all of the scopes that the user granted to the app". Authorization needs no cookies. A blocked pop-up is reported as `popup_failed_to_open`. **Unverified:** the token's exact lifetime (Google speaks only of a few minutes in general), whether a pop-up with nothing to ask still flashes, and how pop-ups behave in an installed iPhone web app.

## How each model covers SPRINT-012

| Flow | A | B | C |
| --- | --- | --- | --- |
| Register, local mode | No Google token | No Google token | No Google token |
| Connect a folder, D6 upload, D3's step | Works | Works: user present, on a tap | Works, as B; the app also shares the new tracker with the service account (unverified) |
| Close into a copy, with retries | Works; a lost answer resumes from the record | Works on the next tap; nothing finishes in the background | As B; once a day at most a token pop-up at Close |
| Old tab's silent close at the first `open` | Works | Works on that tap | As B |
| Every colour mark and batch (page 21) | Works, including the flush on leaving | Needs a live token: a pop-up on a tap after each expiry; the flush on leaving fails once it has expired | Works as today, with no Google token |
| Second device | No prompt | Pop-up on its first tap; consent not asked again | Pop-up only at its first Drive moment |
| Close account, revoke | Server revokes the stored token | The confirm tap gets a token; the server revokes it, then deletes (page 25's order) | As B, and the same token first removes the service account's share |

## Security, privacy and cost

- **A** stores one KMS-encrypted refresh token per member. That is standing access to each member's LifeBuckets files until revoked, or six months unused. It needs a KMS key, a credential store, a client secret, a public callback and production consent status.
- **B** stores no Google credential. A passed token is in server memory only during a request, so there is no standing access. It costs the most pop-ups and breaks page 21's background flush after expiry.
- **C** stores no Google credential either. As in release 1, the service account keeps standing access to each tracker, but not to the History copies, which are never shared with it. Daily saving is unchanged, so it is the smallest build.
- **In every model** the server sees tracker contents while it processes them, and the ask route sends what the screen shows to OpenAI (page 23).

## Team 002

Team 002's purpose says reading calendars and task lists "on demand is not background sync". BI-16 marks a lucket only on a completing call or `POST /api/tasks/sync`, both made with the user present. So Calendar and Tasks need no offline access. Their design stores a refresh token mainly so the API works without the browser. Under B or C, their calls would carry the browser's token, requested with `include_granted_scopes`. They already store each user's OpenAI key, a separate question.

## Decision: A, one stored key

On 11 December Pablo chose **"A: one stored key"**, as 00 relays, over C, which 05 had recommended, and B. The option was put to him as one encrypted, long-lived key on our server, with no pop-ups after the first approval, but with standing access and more to build. [Page 24](24-sprint-012-user-owned-files.md)'s design therefore stands: one KMS-encrypted refresh token per uid, shared with Team 002's design. Pop-up behaviour in the installed iPhone app matters only at the first consent and at a reconnect.

## 05's recommendation before the decision

**C.** It honours "the app keeps no tokens", keeps today's proven daily saving and page 21's queue, and limits Google pop-ups to deliberate moments: connecting a folder, Close day's copy and closing the account. B's hourly pop-ups and failed flushes do not suit a phone app used all day. A buys convenience with standing access Pablo now questions. 06 must prove the share to the service account under `drive.file`, and the pop-up in the installed iPhone app.

**The question put to Pablo, through 00:** C (recommended): no stored Google tokens, a Google pop-up only when connecting a folder, at Close day's copy and when closing the account, and daily taps saved through LifeBuckets' service account as today? Or A: one encrypted stored token, no pop-ups after the first consent, and standing access? Or B: browser tokens only, with a pop-up after each expiry while in use?
