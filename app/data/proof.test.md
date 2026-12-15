# Proof call tests

[Source: proof.test.ts](proof.test.ts) runs [proof.ts](proof.md) against a faked fetch and Vitest's fake timers, in the Node environment; no server or Google call is made.

```mermaid
flowchart LR
    t["proof.ts"] --> f["faked fetch, token,<br/>address, timers"] --> e["expect"]
```

*Figure: Each call's request and answer handling, the outcome in the address, and the repeat.*

| Case | What it shows |
| --- | --- |
| Status | GET with `Authorization: Bearer`, `no-store`; a thin answer filled safely. |
| 404 | The flag is off, with a JSON or a text body: "The proof isn’t available here." |
| 403 | `proof_not_allowed`: "This account can’t use the proof." |
| 401 | Asks to sign in; with no one signed in, nothing is sent. |
| Other refusals | 400, 409, 413 and another 403 keep their code and status; a broken fetch or an answer without a code is offline. |
| Start | `{}` or `{second: true}`; a URL that isn't https or this site is refused. |
| Run | The request shape, and the answer split into verdict, rows and extra fields. |
| Disconnect | `{}` for the first grant, `{grant: 2}` for the second. |
| runBody | Each step keeps only its own fields; empty fields and a bad scan limit are dropped. |
| Mismatch | Sent for C4b and C4c only when ticked; never for another step or when unticked. |
| `?proof=` | Read once and cleared, other parameters and the hash kept; absent changes nothing; malformed is cleared and ignored; each outcome worded. |
| Repeat | Now, then every 30 s, 21 runs and then stopped after 10 minutes; Stop works once; a tick is skipped during a slow run. |

Run with `npm run test:unit`.
