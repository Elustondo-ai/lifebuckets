# Local notice

[Source: LocalNotice.tsx](LocalNotice.tsx) draws GUI page 27: where a local member's work is saved, said on every screen, and what to do when this browser's copy is missing, unreadable or full. Nothing ever starts again from the starter.

```text
┌ Saved only in this browser. Clearing browser data or losing  ┐
│ this device can erase your work. Connect Google Drive to save │
│ your tracker there.                [Connect Google Drive]     │
└───────────────────────────────────────────────────────────────┘
```

*Figure: MOCKUP, a text wireframe of the local notice (GUI page 27), not the live app.*

| Export | Contract |
| --- | --- |
| `LocalNotice({driveAllowed, offline, onConnect})` | Region "Where your work is saved"; the link only when Drive is open to the account and online. |
| `LocalMissing`, `LocalUnreadable` | "Your LifeBuckets tracker isn't in this browser." with Sign out only; "LifeBuckets can't read its data in this browser." with Reload and Sign out. |
| `StorageFull` | The last change wasn't kept; Download my data, and Connect Google Drive where open. |
| `saveFile(name, bytes)` | Saves the `.xlsx` through a temporary link. |
