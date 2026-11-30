# Production build checks

Before LifeBuckets could serve the owner from Firebase, the build had to tell the local demo apart from personal production and refuse to build a production artifact with missing settings.
That work was implemented and tested locally on 11 September 2026. Its deployment belongs to 11 Operations and is not covered here.

```mermaid
flowchart TB
    cmd["npm run build:production"]
    check["scripts/check-production.mjs"]
    ok{"Project and auth domain<br/>match the production target?"}
    build["Hosted build<br/>react-router build --mode hosted"]
    stop["Refuse before building"]
    cmd --> check --> ok
    ok -->|"yes"| build
    ok -->|"missing or wrong"| stop
    classDef refuse fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class stop refuse
```

*Figure: The guarded production build, as defined in `package.json` at commit `5737a9b`. The ordinary `npm run build` skips this check; the record says it keeps the separate demo emulator settings.*

## What changed in the code

- Demo emulator settings and production public SDK settings were separated, with strict project and auth-domain validation.
- `build:production` refuses to build when configuration is missing.
- Session start and interrupted cleanup use the same selected Firebase identity.
- Sign-in can be a Google popup or email and password; the synthetic sign-in labels never appear in production.
- Local color saves and the "server sync is not connected" notice were kept.

## The run

Against the task baseline `40a9c60` (not in this repository): typecheck passed, 18 unit tests and 18 browser tests passed against a rebuilt local artifact and isolated emulators (log: `docs/09-build-and-test/production-config-evidence/browser-run.log` at commit `5737a9b`).

With production configuration absent, `node scripts/check-production.mjs` refused the build, as intended.

No production build or live sign-in was validated in this run; the registered web-app configuration did not exist yet.

## Hand-off

The note ended waiting for the owner to choose the sign-in method, the initial data and the region. 11 Operations has migrated those choices and the deployment into [its production environment page](../11-operational-reality-devops-and-user-acceptance/01-production-environment.md).
Source: `docs/09-build-and-test/production-config-progress.md` at commit `5737a9b`.
