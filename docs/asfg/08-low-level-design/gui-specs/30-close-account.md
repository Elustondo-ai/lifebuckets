# Close account: leaving LifeBuckets with every file kept

A person can leave LifeBuckets from the profile menu. Closing an account ends the LifeBuckets registration and signs them out. It changes nothing in Google Drive: the tracker, the open day, every saved copy, the folder and its sharing all stay as they are. It takes two deliberate confirmations. Closing also removes LifeBuckets' access to the person's Google account. It never changes who the files are shared with.

**Status.** New on 11 December 2026 for SPRINT-012 (R4), on Pablo's D7 "Download + guidance" ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief. Updated on 12 December 2026 for Pablo's Drive architecture of that day: Close account is one of three controls on [page 32](32-account-menu-and-drive-approval.md): it revokes, then deletes. Updated on 13 December 2026 with the link to Google's list of apps with access, from 11's [page 28](../../11-operational-reality-devops-and-user-acceptance/28-sprint-013-integration-identity-and-consent.md). This is a GUI Specs proposal: not reviewed, and not built. The design is 05's [page 25](../../05-high-level-design-and-architecture/25-sprint-012-membership-and-local-store.md). **Confirmed by Pablo** on 11 December: an account that never connected a folder has its browser copy deleted after the download is offered and both confirmations are given ("Delete after download"). **Confirmed by Pablo** on 11 December, "Yes, revoke": closing also revokes LifeBuckets' Google access, which ends its Calendar and Tasks access too, and changes no file or sharing. Updated again on 12 December for the full `drive` scope (**Confirmed by Pablo**): row 3 names Drive, Calendar and Tasks. Every consequential step here is listed on [page 33](33-consequential-operations.md).

```mermaid
flowchart LR
    m["Profile menu:<br/>Close account…"] --> c1["First confirmation:<br/>what closes, what stays"]
    c1 -->|Cancel| x["Nothing changed"]
    c1 -->|Continue| c2["Second: type CLOSE"]
    c2 -->|"Cancel, wrong text,<br/>expired"| x
    c2 -->|"Close account"| d["Closed and signed out;<br/>guidance shown"]
```

*Figure: Two confirmations. Every way out before the last button leaves the account and every file unchanged.*

## Where it is

In the avatar's panel, after a divider and apart from Sign out: "Close account…" in red text, 48 px tall. Close day is never in this panel (**Confirmed by Pablo**, brief).

The steps follow UI model [page 19](../ui-model/19-closing-an-account.md): `first`, `second`, `closing`, then `deleting_local` for a local-only account, and `signed_out`. Signing out also clears the trusted copy and the queue.

## First confirmation, a full-screen dialog

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 1 | Heading | Close your LifeBuckets account? | Dialog "Close account", `aria-modal="true"`; focus starts on Cancel |
| 2 | Who | Account: {account} | The signed-in Google account's name |
| 3 | What closes | Your LifeBuckets registration, and LifeBuckets' access to your Google Drive, and to Calendar and Tasks once they're built. You'll be signed out, and other devices signed in to this account can't save changes any more. | – |
| 4 | What stays in Drive, linked users | Your tracker "{tracker name}", your open day, the folder "{folder}" and every saved day stay in your Google Drive, unchanged. Their sharing stays as it is. | – |
| 4a | Sharing, linked users whose tracker is shared with LifeBuckets | LifeBuckets' access to your Google account ends, but sharing doesn't. Your tracker stays shared with LifeBuckets ({service account}) and with anyone you added, until you remove them in Google Drive. | For users linked before SPRINT-012, who keep their shared tracker (D3). {service account} is filled in by the app; the spec never names it |
| 5 | Local-only users, instead of 4 | Your buckets and {k} saved days are only in this browser, and they will be deleted when your account closes. Download them first to keep a file. | With **Download my data**: one .xlsx built in the browser, the tracker's tabs plus a History tab with every saved day (D7) |
| 6 | The open day | Your open day isn't closed. | Closing the account never closes the day (brief) |
| 7 | Changes waiting | {n} changes haven't reached your tracker yet. Save them before closing. | Continue stays disabled, with Sync now, until the queue is empty |
| 8 | Buttons | **Continue** · Cancel | Cancel and Esc change nothing. 403 `recent_sign_in_needed`, for a sign-in older than 5 minutes: "For your safety, sign in to Google again to close your account." with **Sign in again** |

## Second confirmation

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 9 | Instruction | Type CLOSE to close your account. | – |
| 10 | Field | (empty) | Label "Type CLOSE"; `autocapitalize="characters"`. Accepts CLOSE in any letter case, ignoring spaces at either end (Proposed) |
| 11 | Close account, red, 52 px | Close account | Disabled until the field matches. Shows "Closing your account…" while it runs |
| 12 | Cancel | Cancel | Nothing changes |

## After closing

A screen replaces the app: **"Your account is closed."** With a folder, it then says: Your files in Google Drive are untouched, and nothing was deleted or unshared. Closing your account doesn't change who your files are shared with. LifeBuckets no longer has access to your Google account; you can check this on Google's list of apps with access. A button, **Open Google's list of apps with access ↗**, opens https://myaccount.google.com/linkedapps, which Google calls the linked apps page (11's page 28). Local-only, it says instead: "Its data in this browser is deleted, and LifeBuckets no longer has access to your Google account." Both have the buttons **Register again** and Done. Registering again with the same Google account starts a new registration and asks for Google access again; the old files stay separate and unchanged, and the user can pick the same or another folder (brief).

For a linked user whose tracker is shared with LifeBuckets, the screen adds the steps to stop sharing it:
1. Open "{tracker name}" in Google Sheets.
2. Tap Share.
3. Next to {service account}, choose Remove access, then Save.
4. Remove anyone else you no longer want to share it with the same way.

## States

| State | What changes |
| --- | --- |
| 410 `challenge_expired` after 5 minutes, or 400 `challenge_invalid` for a used challenge or another account | Expired: "This took too long, so your account wasn't closed. Start again." Invalid: "Your account wasn't closed. Start again." Both return to the first confirmation; nothing changed |
| 502 `revoke_failed` | "LifeBuckets couldn't remove its Google access, so your account is still open. Try again." **Try again** reuses the same challenge while it's valid; after 410 `challenge_expired`, the user starts again. Nothing is deleted or closed |
| `delete_failed`, local-only | "Your account is closed, but this browser's copy couldn't be deleted." with **Try again**. Nothing else changes |
| Closing failed | "Your account wasn't closed. Nothing changed. Try again." |
| Offline | Close account… is disabled with "Closing an account needs a connection." |
| Another device, after closing | Its next call gets 403 `not_registered` or 409 `membership_changed`, and it signs out ([page 26](26-register-and-log-in.md)); nothing is written |
