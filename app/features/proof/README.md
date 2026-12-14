# Drive proof

This folder holds SPRINT-013 phase 1's hidden experiment page, which runs 06's experiments A to G, C3 and C6 against deployed dev while `LIFEBUCKETS_PROOF=on`. No menu links to it; the [route](../../routes/proof.md) is `/proof`, and production never serves its API.

```mermaid
flowchart LR
    r["routes/proof.tsx"] --> p["ProofPanel"] --> d["data/proof.ts"] --> s["/api/proof/*<br/>server/proof.py"]
```

*Figure: The page, the panel, the browser calls and the server's proof endpoint.*

- [Proof panel](ProofPanel.md): status, Connect, Register a folder, Name an outside item, the steps, Disconnect, results and peaks.
- `proof.css`: the page's plain layout, with 44 px controls.

The calls and their unit tests are in [proof.md](../../data/proof.md) and [proof.test.md](../../data/proof.test.md). Pablo's rules hold here: no Google Picker, no Google token in the browser, and no file ID or email asked for or shown.
