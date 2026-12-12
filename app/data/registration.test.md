# Registration tests

[Source: registration.test.ts](registration.test.ts) runs the calls against a fake server, in Vitest's Node environment.

```mermaid
flowchart LR
    t["read, register, recordLocal"] --> f["fake ApiCall"] --> e["expect: path, body, state, code"]
```

*Figure: The calls run unchanged against a recorded server.*

| Case | What it shows | Spec |
| --- | --- | --- |
| Parse | The four states, a regId exactly when registered, GET's `local` markers (ec4500f). | UI model 14 |
| Read | The path, and `offline` or `membership_changed` passed on as codes. | UI model 14, 22 |
| Register | The tap's request key; 409 `already_registered` continues as Log in. | S012-AC01 |
| Header | `X-LifeBuckets-Registration`, T2's name. | UI model 14 |
| Local markers | Reported and read best effort as `{started, snapshotDay, snapshots}`; the old names read as absent; a failure answers null and never fails the page. | UI model 15 |

Run with `npm run test:unit`.
