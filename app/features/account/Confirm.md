# Confirm

[Source: Confirm.tsx](Confirm.tsx) is every consequential operation's confirmation (GUI page 33): a modal dialog naming what happens, with focus on Cancel so Enter never confirms by accident.

```text
┌ Disconnect Google? ──────────────────────┐
│ …what ends, what stays…                   │
│ [ Disconnect ]  [ Cancel ← focus ]        │
└───────────────────────────────────────────┘
```

*Figure: MOCKUP, a text wireframe of a confirmation (GUI page 33), not the live app.*

| Prop | Contract |
| --- | --- |
| `title`, `children` | The question and what it names. |
| `confirm`, `danger`, `busy` | The button, red for Close account, with its busy label; disabled while busy or not yet allowed. |
| `cancel`, `onCancel` | Cancel and Esc change nothing. |
