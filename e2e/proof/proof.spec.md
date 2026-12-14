# Proof page spec

[Source: proof.spec.ts](proof.spec.ts) checks SPRINT-013 phase 1's hidden `/proof` page ([server/proof.md](../../server/proof.md), [ProofPanel.md](../../app/features/proof/ProofPanel.md)) in the local emulator run.

| Test | Shows | Criteria |
| --- | --- | --- |
| Flag off (the normal run) | Every `/api/proof` route is absent, and the signed-in page says "The proof isn’t available here." | S013-AC24 |
| Flag on (`LIFEBUCKETS_PROOF=on` exported) | Connect goes through the simulated consent and the static `/proof-callback.html`, back to `/proof` with no code in the address; the folder registers by its link; discovery passes; no row shows an ID | S013-AC26, AC27, AC29 |

Hosting's `**` rewrite sends `/proof` to the app on dev. The local static server (`e2e/serve.mjs`, unchanged) serves only `/` and `/assistant` as the app, so the spec answers `/proof` with `build/client/index.html` itself. The deployed run is 06's session with Pablo.
