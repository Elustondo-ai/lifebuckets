# Release identifiers from September 2026

This is a reference ledger. Operations kept the Hosting versions, releases and backend revisions in its [release history](../11-operational-reality-devops-and-user-acceptance/02-release-history.md), which has the timeline visual. It dropped the build IDs, image digests and file hashes, which are kept here so the audit trail survives the old folders' deletion.
Every value is as reported by the implementing agent at the time and was not re-checked against the cloud. The owner's account details, the web app ID and the backend URL are left out on purpose.

| Release | Source commit (not in this repository) | Identifiers |
| --- | --- | --- |
| R1, 2026-09-11, personal production | `f8c2a48` | Hosting version `e8605d5a2672eaed`, release `1789102092890000`; app shell `e82c9334463d3c1c`; `index.html` SHA-256 `e33e71b7edd730773fd884a90ae02436ce213946ee3479adabc40474797c4c4e`; `sw.js` SHA-256 `4b06a09762110852f652c7589dfe6f4dbe68a2dd6f930cf105a474f7b533db2d` |
| R2, 2026-09-12 05:27 UTC, Sprint 003 | `5799be0` | Hosting version `19ef15029c1f2c67`, release `1789190879345000`; app shell `6cf74b2b4a0e4aa6`; `index.html` SHA-256 `8ce20daed682d773544e44ec8a041324d421853cd8ccb7d412749c560def44a4`; `sw.js` SHA-256 `b07b01c94c8792901344750ac07d87de08343f4f61ea3dc0cf97f5b23db6f3e5`; both matched the local build byte for byte |
| R3, 2026-09-12 18:10 UTC, Sprint 004 | `0d4ccfa` | Cloud Build `365aa0cb-12b5-454b-b292-8a4cf2987bf6`; image digest `sha256:90f9e3f1e6f981f94cd4f4a7e5c3be6e599cfe092079027026b6230160d857b3`; revision `lifebuckets-chat-00001-jq4`; Hosting version `85633a9c18db043f`, release `1789236640206000`; secret version 1 |
| R4, 2026-09-13, Sprint 005 | `a4026bb` | Cloud Build `ad1f0689-35d1-4214-9fa2-75c0259e90d6`; image digest `sha256:2dc594960d0c341318e3462ace18e48328fa754ff020df02008f5e31ca622ee5`; revision `lifebuckets-chat-00002-t8b`; Hosting version `d369e00b6623fead`, release `1789271380259000` |

Values are copied in full from the sources below, which also remain readable with `git show 5737a9b:<path>`.

## Notes the ledger depends on

- A Hosting release ID is a microsecond timestamp. The records for R2, R3 and R4 each name the release before them, so the chain is continuous.
- R3's first Cloud Build submission was refused for permissions right after the APIs were enabled. The retry succeeded.
- The project, region and secret names are also in the code (`scripts/chatkit/deploy.py`). The build IDs, image digests and file hashes above appear nowhere else in `docs/asfg/`.

Sources at commit `5737a9b`: `docs/11-operational-reality/production-deployment-2026-09-11.md`, `production-deployment-2026-09-12.md`, `sprint-004-hosted-deployment.md` and `sprint-005-hosted-deployment.md`.
