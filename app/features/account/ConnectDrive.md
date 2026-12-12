# Connect Google Drive

[Source: ConnectDrive.tsx](ConnectDrive.tsx) draws GUI page 28, and page 29's folder step for a member linked before folders (`purpose: "folder"`). Nothing moves before the user agrees, and nothing in the browser is deleted.

```mermaid
stateDiagram-v2
    direction LR
    explain --> approving: Connect Google Drive
    approving --> explain: denied, closed, blocked, other account
    approving --> picking: connected
    picking --> connecting: Choose this folder
    connecting --> choose: choose_tracker
    choose --> connecting: Use this tracker, or Create a new one
    connecting --> connected: linked
    connecting --> failed: verify_failed, not_invited
```

*Figure: The steps; `/?drive=connected` from a full-window approval starts at picking.*

| Part | Contract |
| --- | --- |
| Explain | Where, who can see it, what approving allows (Google's wording), the unverified-app warning, and what moves; Connect Google Drive · Not now. |
| Outcomes | Blocked pop-up (with Continue in this window), not open to the account (Back to my day only), cancelled or denied, another account (Try again). |
| Choose | "This folder already has a LifeBuckets tracker, "{name}"." Use this tracker, named "Use this tracker, {name}" for each one found (local work stays, unused), or Create a new tracker from this browser. |
| Connected | "Your tracker is in Google Drive." with Open in Google Sheets ↗ and Continue. |

`DriveActions` is what it needs from client.ts. Tests: [account.test.md](account.test.md).
