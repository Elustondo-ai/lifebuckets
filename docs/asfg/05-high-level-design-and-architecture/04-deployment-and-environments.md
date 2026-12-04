# Deployment and environments

LifeBuckets ships as two independent pieces: static files on Firebase Hosting and one container on Cloud Run.
They release separately, and guards in the code keep local review and personal production from mixing.

```mermaid
flowchart TB
    subgraph dev["Developer machine"]
        build["npm run build:production<br/>React Router and Vite, then sw.js"]
        deploy["scripts/chatkit/deploy.py"]
    end
    subgraph gcp["Google Cloud"]
        hosting["Firebase Hosting<br/>build/client, SPA fallback"]
        rules["Firestore rules and indexes"]
        cbuild["Cloud Build"]
        registry["Artifact Registry image"]
        run["Cloud Run: lifebuckets-chat<br/>min 0, max 1, concurrency 8"]
        secret["Secret Manager<br/>OpenAI key"]
    end
    build -->|"firebase deploy"| hosting
    build -.->|"deployed separately"| rules
    deploy --> cbuild --> registry --> run
    secret -.->|"injected at start"| run
    hosting -->|"/api/chatkit rewrite"| run
```

*Figure: How each piece reaches the production project `lifebuckets-bd43d`, drawn from `package.json`, `firebase.json`, `server/Dockerfile` and `deploy.py`. The Hosting command comes from the deployment record `docs/11-operational-reality/production-deployment-2026-09-12.md` at commit `5737a9b`; no script in the repository runs it. Live state was not inspected.*

## The chat service as `deploy.py` declares it

| Setting | Value | Why it matters |
| --- | --- | --- |
| Instances | minimum 0, maximum 1 | Costs nothing when idle; one instance keeps in-memory chats consistent |
| Concurrency | 8 requests, one Uvicorn worker | Several streams share one process |
| Size and time | 1 CPU, 512 MiB, 60-second timeout | 60 seconds also matches the Hosting proxy limit the plan cites |
| Ingress | public, unauthenticated at the Cloud Run layer | Hosting must reach it; the server's token and owner checks guard every paid call |
| Identity | dedicated runtime service account | `deploy.py` grants it the OpenAI secret and no other role; it needs no Firestore access |
| Region | `northamerica-northeast1` (Montréal) | Hosting rewrite and service must agree; this is not OpenAI data residency |

## Two environments, kept apart by code

Local review uses the `demo-lifebuckets` emulators and synthetic accounts. Personal production uses `lifebuckets-bd43d`. The [Context system page](../01-context-and-domain-analysis/02-system-context.md) compares them in full.

- A production build fails unless the project and auth domain are exactly LifeBuckets' ([`config.ts`](../../../app/data/config.ts)).
- A local build refuses to run on any host except `localhost` or `127.0.0.1` ([`client.ts`](../../../app/data/client.ts)).
- The production server refuses emulator variables, a simulated provider, any model but `gpt-4.1-mini`, and a missing owner or key ([`app.py`](../../../server/app.py), [`auth.py`](../../../server/auth.py)).

## What the records report

The operations records report Hosting live since 11 September 2026, the Assistant backend since 12 September, and the Sprint 005 revision since 13 September (`docs/11-operational-reality/sprint-005-hosted-deployment.md` at commit `5737a9b`).
Those release commits are not in this repository, so the deployed code cannot be matched to the baseline. `deploy.py` also accepts only the Sprint 004 branch. Both findings come from [Context's repository drift](../01-context-and-domain-analysis/10-repository-drift.md) and are handed to Stage 11.
