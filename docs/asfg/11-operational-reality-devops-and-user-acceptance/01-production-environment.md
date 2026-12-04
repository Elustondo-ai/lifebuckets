# Personal production environment

LifeBuckets runs in two places: a local review setup on Firebase emulators, and a personal production setup in the Google Cloud project `lifebuckets-bd43d`. This page explains how production was set up in September 2026 and the rules that keep it apart from testing.
Treat it as a historical record. The facts come from records written on 11–13 September 2026, and nobody has inspected the live project since then.

```mermaid
flowchart LR
    local["<b>Local review</b><br/>demo-lifebuckets<br/>emulators on loopback<br/>ports 9099 and 8080<br/>synthetic accounts"]
    prod["<b>Personal production</b><br/>lifebuckets-bd43d<br/>Hosting, Google sign-in<br/>Firestore, Montréal<br/>Cloud Run lifebuckets-chat<br/>key in Secret Manager"]
    legacy["Legacy lifebuckets-c3050<br/>and other projects"]
    local -. "fixtures never point here" .-x prod
    prod -. "data never copied into tests" .-x local
    legacy -. "not used" .-x prod
    classDef prodc fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef localc fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef forbidden fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class prod prodc
    class local localc
    class legacy forbidden
```

*Figure: The two environments and the flows the records forbid (crossed dotted lines). The production identities are hard-coded in [`deploy.py`](../../../scripts/chatkit/deploy.py), [`check-production.mjs`](../../../scripts/check-production.mjs) and [`firebase.json`](../../../firebase.json).*

## What production holds, as recorded

- **Hosting and database.** The Hosting site existed before the first release. The Firestore `(default)` database was created on 11 September 2026 in Montréal (`northamerica-northeast1`), the region Pablo chose.
- **Data.** Only the owner's real records: 7 categories and 49 luckets created with blank colors and an open day of 2026-09-11. No legacy import, no synthetic users, no fixture colors.
- **Sign-in.** Google, for one owner account that Pablo named. The address is in the original record and is not repeated here.
- **Chat backend** (added 12 September). Cloud Run service `lifebuckets-chat` runs as `lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com`. It reads the OpenAI key from the secret `lifebuckets-chat-openai` as `OPENAI_API_KEY`. The key value never appears in builds, logs or documents.

## Access rules

- **Code shows** that [`firestore.rules`](../../../firestore.rules) lets the owner read only their own profile and luckets, and denies every client write.
- Color edits stay in the browser that made them. Hosting adds no server synchronization, so unsent edits exist only on that device.
- The web app's files are public. Personal data needs sign-in and owner authorization, and the chat server serves only the configured owner ([data and privacy constraints](../01-context-and-domain-analysis/07-data-and-privacy-constraints.md)).

## Keeping the environments apart

- Local tests run only against `demo-lifebuckets` on loopback emulators with synthetic accounts.
- Production data is never used for emulator, load or destructive tests, and is never copied into test evidence.
- Every production command names `--project lifebuckets-bd43d` explicitly and never relies on a CLI default. `deploy.py` does this for every `gcloud` call.
- No other project's infrastructure is used, including the legacy `lifebuckets-c3050` project.

## What is unknown today

Whether these resources are configured as recorded. On 30 November 2026 the owner reported that the web app and Google sign-in still work (see the [two deployment limits](README.md#two-deployment-limits)); nobody has inspected the project. Also unknown: billing status, which Hosting release and Cloud Run revision are serving, and whether rules or data changed after 13 September 2026. Answering these needs a read-only inspection that Pablo authorizes.

Sources at commit `5737a9b`: `docs/11-operational-reality/production-environment.md` (declaration), `deployment-preflight-2026-09-11.md`, `production-deployment-2026-09-11.md` (R1) and `sprint-004-hosted-deployment.md` (R3) in the same folder. See also the [system context](../01-context-and-domain-analysis/02-system-context.md). The deployment structure is in [05 Architecture](../05-high-level-design-and-architecture/04-deployment-and-environments.md).
