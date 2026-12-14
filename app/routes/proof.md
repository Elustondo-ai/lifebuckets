# Proof route

[Source: proof.tsx](proof.tsx) is `/proof`, SPRINT-013 phase 1's hidden experiment page. No menu links to it, and its meta asks search engines not to index it. It opens the existing Firebase sign-in through [client.ts](../data/client.md) (`boot`, then `idToken`), and hands [ProofPanel](../features/proof/ProofPanel.md) the calls of [proof.ts](../data/proof.md).

```mermaid
sequenceDiagram
    participant P as /proof
    participant S as Server
    participant G as Google consent
    P->>S: POST /api/proof/start
    S-->>P: {url}
    P->>G: location.assign(url)
    G->>P: /proof-callback.html posts the code
    P->>P: /proof?proof=connected, read once, then cleared
```

*Figure: Connect leaves the page and comes back with its outcome in the address.*

| Part | Contract |
| --- | --- |
| Header | LifeBuckets (a link to the life map) and the heading "Drive proof". |
| Outcome | `takeOutcome(window)` reads `?proof=` and removes it with `history.replaceState`; a second effect run finds nothing and keeps the first. |
| Session | "Opening the proof…" until `client.boot()` ends; then the panel. A full-page load keeps only a remembered sign-in, so the tester signs in with "Remember data on this trusted device" ticked. |

The browser test is 09's `e2e/proof/proof.spec.ts`: with the flag off the page says the proof isn't available; with it on, in a local simulated run, it consents and runs A.
