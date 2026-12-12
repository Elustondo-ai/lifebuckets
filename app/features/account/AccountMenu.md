# Account menu

[Source: AccountMenu.tsx](AccountMenu.tsx) draws GUI page 32's menu: three exits that look alike but do different things, each with its own line. Close day is never here.

```text
Pat Doe · Saved only in this browser
Connect Google Drive   Saves your tracker in a folder…
Sign out               Signs you out on this device…
──────────────────────
Close account…  (red)  Ends your LifeBuckets account…
```

*Figure: MOCKUP, a text wireframe of the account menu for a local member (GUI page 32), not the live app.*

| Item | Shown to |
| --- | --- |
| Connect Google Drive | Local members; disabled with its reason when Drive isn't open |
| Reconnect Google | Linked members under "Drive needs approval" |
| Disconnect Google | Linked members: a confirmation, then waiting changes go first, or **Disconnect anyway** names how many wait |
| Link a different tracker | Members linked before folders |
| Sign out · Close account… | Everyone; Close account needs a connection |
