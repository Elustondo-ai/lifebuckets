# Proof calls

[Source: proof.ts](proof.ts) makes the hidden proof page's calls to `/api/proof/*` ([server/proof.py](../../server/proof.py)) for SPRINT-013 phase 1. Each sends the Firebase ID token as `Authorization: Bearer`, `cache: 'no-store'`. No Google token reaches the browser, and the server answers no file ID or email.

```mermaid
flowchart LR
    c["call(path, body?)"] --> t{"token?"}
    t -- no --> si["sign_in"]
    t -- yes --> f["fetch"] --> s{"status"}
    s -- 404 --> u["unavailable"]
    s -- 401 --> si
    s -- "403 proof_not_allowed" --> n["not_allowed"]
    s -- "other {code}" --> r["refused: code (status)"]
    s -- "2xx object" --> ok["answer"]
```

*Figure: How each answer becomes a result or a `ProofError` with its kind.*

| Export | Contract |
| --- | --- |
| `proofStatus` | `GET /api/proof/status`, parsed safely: grants, root name, item and named-item names, steps, evidence, peaks. |
| `proofStart(deps, second?)` | `POST /api/proof/start`, `{}` or `{second: true}`; answers the consent URL, which must start `https://` or `/`. |
| `runBody`, `proofRun` | `POST /api/proof/run {step, input, switches}`. Only the step's fields are sent: bind the link, withhold and a whole scan limit above 0; name the link and name; aside `aside` as true or false; C6 the target and `cutAfterCreate`; C4b and C4c `mismatch`, only when ticked. Empty fields are left out. The answer splits into `verdict`, `rows` and the other fields as `extra`. |
| `proofDisconnect(deps, grant?)` | `POST /api/proof/disconnect`, `{}` or `{grant: 2}`. |
| `ProofError` | `kind` is unavailable, not_allowed, sign_in, offline (no answer, or one without a code) or refused, with `code` and `status`. |
| `takeOutcome`, `outcomeText` | Reads `?proof=` once and removes it, keeping other parameters; words the eight outcomes, and an unknown one plainly. |
| `repeat` | Runs now, then every 30 s, and stops by itself after 10 minutes; a tick is skipped while a run is still going. |

Tests: [proof.test.md](proof.test.md). The page: [ProofPanel](../features/proof/ProofPanel.md).
