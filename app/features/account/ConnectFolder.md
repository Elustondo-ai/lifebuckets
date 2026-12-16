# Connect a shared folder

[Source: ConnectFolder.tsx](ConnectFolder.tsx) is SPRINT-013's Connect, GUI pages 34 and 35 on one screen, shown when the registration says `four_steps`. It replaces the folder browser and the full-Drive approval of [ConnectDrive](ConnectDrive.md).

```mermaid
flowchart LR
    s["1 Share a folder you own<br/>with LifeBuckets' address"] --> l["2 Enter its link"]
    l -->|"Check link: wrong share"| l
    l -->|"LifeBuckets can open it"| g["3 Approve Google<br/>drive.file only"]
    g --> c["Five folder checks,<br/>then the tracker is made"]
    c -->|"not your folder, or in use"| l
    c --> d["Your folder is connected"]
```

*Figure: The link is checked before Google opens, so a wrong share shows at once. Whose folder it is can only be checked after the approval.*

- After a refusal about the folder, the approval stays, and the button reads "Connect this folder".
- With pop-ups blocked, "Continue in this window" keeps the link for this tab; the page finishes by itself when Google returns.
- Nothing in the browser is deleted, and nothing moves before the checks pass.

Tests: [account.test.md](account.test.md), [connect-folder.spec.md](../../../e2e/account/connect-folder.spec.md) and [test_drive_folder.md](../../../server/tests/test_drive_folder.md).
