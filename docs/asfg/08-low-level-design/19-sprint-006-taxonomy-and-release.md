# Sprint 006: taxonomy path fix and release script

Two Sprint 006 changes outside the Drive feature itself. Pablo put the taxonomy fix inside the sprint (B6). AC11 lets the release script deploy the Sprint 006 branch, and the same script gains the Drive release steps for the hosted check.

```mermaid
flowchart TD
    a["deploy.py step<br/>with --execute"] --> c1{"HEAD equals<br/>--commit?"}
    c1 -- no --> r1["Refused,<br/>no cloud command"]
    c1 -- yes --> c2{"Working tree<br/>clean?"}
    c2 -- no --> r1
    c2 -- yes --> c3{"Branch is<br/>RELEASE_BRANCH?"}
    c3 -- no --> r1
    c3 -- yes --> pf["preflight, then the step:<br/>the first cloud command"]
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class r1 bad
```

*Figure: The release script's candidate checks, in today's order. Sprint 006 changes only the branch it accepts.*

## Taxonomy path (AC09)

- *Actual:* `scripts/fixtures/seed.mjs`, `scripts/production/initialize-owner.mjs` and `e2e/app.spec.ts` read `docs/08-specifications-as-code/taxonomy.json`, which does not exist ([taxonomy page](04-taxonomy.md)).
- *Change:* each reads `docs/08-low-level-design/taxonomy.json`, the file's current path; nothing else changes. The file does not move in Sprint 006, because its proposed home in `app/data/` is outside the 36 paths.
- *Check:* the seed runs in every browser gate, and the map test compares names and codes with the file. The owner script runs only against production, so the check is that no file still mentions `08-specifications-as-code`.
- Each of the three files gets its companion: `seed.md`, `initialize-owner.md` and `app.spec.md`.
- Deleting the old `docs/08-low-level-design/` folder before the file moves would break all three again.

## Release branch (AC11)

- *Actual:* `committed_candidate()` in `scripts/chatkit/deploy.py` accepts only `codex/sprint-004-chatkit-poc`.
- *Change:* a module constant `RELEASE_BRANCH`, set to the one branch Pablo names for Sprint 006, replaces that literal. The error becomes "Use the approved release branch". No pattern and no list.
- The other checks and their order stay as they are: HEAD equals `--commit`, then a clean tree, then the branch. All three run before `preflight()` and before any `gcloud`, `firebase` or network call.
- *Proposed value:* `codex/sprint-006-google-drive-access`, the current sprint branch, until Pablo names another ([R1](11-sprint-006-drive-specs.md#review-questions)).
- *Test:* with `run` replaced by a recorder, the named branch passes. Another branch, a dirty tree and a different commit are each refused before any recorded `gcloud` or `firebase` command.

## Drive release steps (S006-HOSTED)

- `provision` creates the client-secret secret and the grant secret if absent. It adds the client secret's first version from `.env.local` (`DRIVE_CLIENT_SECRET`), as it already adds the OpenAI key.
- It grants the runtime account Secret Accessor on both secrets and Secret Version Manager on the grant secret only.
- `backend` adds the production settings from [page 17](17-drive-simulated-google-and-settings.md#settings) to `--set-env-vars`; the client ID and Picker key also come from `.env.local`.
- It binds only `DRIVE_CLIENT_SECRET` through `--set-secrets`, never the grant secret, which the service reads and writes itself. It keeps `--max-instances=1`.
- `verify_endpoint` also expects 401 from anonymous `GET /api/drive` and `POST /api/drive/connect`.
- Creating the OAuth client and the API key stays a manual step under B5, and every run of the script still needs Pablo's approval (B9).
