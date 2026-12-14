# Security rules tests

[Source: ownership.test.mjs](ownership.test.mjs) runs against the local Firestore emulator (`npm run test:rules`) with `@firebase/rules-unit-testing` and the browser SDK.

| Test | What it shows | Rules |
| --- | --- | --- |
| Owner reads | An account reads its own profile and filtered rows, not the whole collection. | `firestore.rules` |
| Cross-owner and anonymous reads | Refused. | `firestore.rules` |
| Writes | Every life-map write is refused, even to the owner. | `firestore.rules` |
| Tracker link database | Signed-in and anonymous browsers can neither read, list, write nor delete any of the thirteen collections in `lifebuckets-links`: `links` and `sheets`; SPRINT-012's `members`, `former_links`, `allowlist`, `close_challenges`, `close_records`, `audit`, `credentials` and `oauth_states`; and SPRINT-013 phase 1's `proof_roots`, `proof_credentials` and `proof_items`, a member's own record included; every server record is unchanged afterwards. | `firestore.links.rules` |

```mermaid
flowchart LR
    t["Test"] -->|"PUT rules for lifebuckets-links"| e["Firestore emulator"]
    a["firebase-admin (server role)"] -->|"seed one document per collection"| e
    b["Browser SDK, mock tokens"] -->|"get, set, delete, list: all refused"| e
```

*Figure: The link test loads that database's own rules, writes as the server, then tries every browser operation.*

firebase-tools does not load rules for a second database into the emulator, so the test loads `firestore.links.rules` through the emulator's per-database endpoint. This proves the rules file; that the hosted database uses it is checked at release (page 16 of 11's folder).
