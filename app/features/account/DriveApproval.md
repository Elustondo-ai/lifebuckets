# Drive needs approval

[Source: DriveApproval.tsx](DriveApproval.tsx) draws GUI page 32's band and screen for a linked member whose Google approval is gone (403 `grant_ended`), and page 28's earlier-days band.

```text
┌ Google is disconnected, so LifeBuckets can't open or save ┐
│ your tracker.                       [ Reconnect Google ]   │
└────────────────────────────────────────────────────────────┘
```

*Figure: MOCKUP, a text wireframe of the approval band (GUI page 32), not the live app.*

| Export | Contract |
| --- | --- |
| `DriveApprovalBand({reason, notInvited, offline, onReconnect})` | Worded by `reason` (`disconnected` or `ended`); a member off the allowlist gets "Google Drive isn't open to your account yet." and no Reconnect. |
| `DriveApprovalScreen` | An untrusted device: the band, Reconnect Google and Sign out only. |
| `UploadBand({upload, paused, onRetry})` | "3 of 7 earlier days uploaded", each day listed, a failed one "will retry"; paused: "Earlier days wait until you reconnect." |
