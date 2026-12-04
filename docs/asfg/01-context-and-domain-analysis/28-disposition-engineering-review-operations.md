# Old docs disposition: `docs/09-engineering/`, stages 10 and 11

Part of the [disposition record](23-disposition-summary.md), which explains the outcomes and shows the totals. This unit covers 28 of the 152 tracked files, cited at commit `5737a9b`.

| Old file (under `docs/`) | Outcome | Where it went, or why not |
| --- | --- | --- |
| `09-engineering/README.md` | dropped | navigation page only; replaced by its ASFG folder README |
| `09-engineering/sprint-004/README.md` | migrated | [09/03](../09-build-and-test-cycle/03-local-review-setup.md) |
| `09-engineering/sprint-004/assistant-desktop-chat.png` | copied | [evidence/sprint-004/assistant-desktop-chat.png](evidence/sprint-004/assistant-desktop-chat.png); no current test writes it |
| `09-engineering/sprint-004/assistant-live-phone.png` | stays (code) | `live-check.mjs` writes it; copy [09/…live-phone.png](../09-build-and-test-cycle/images/sprint-004-assistant-live-phone.png) |
| `09-engineering/sprint-004/assistant-phone-chat.png` | copied | [evidence/sprint-004/assistant-phone-chat.png](evidence/sprint-004/assistant-phone-chat.png); no current test writes it |
| `09-engineering/sprint-004/assistant-phone-welcome.png` | copied | [evidence/sprint-004/assistant-phone-welcome.png](evidence/sprint-004/assistant-phone-welcome.png); no current test writes it |
| `09-engineering/sprint-004/hosted-recovery-1440.png` | stays (code) | `hosted.spec.ts` writes it; copy [here](evidence/sprint-004/hosted-recovery-1440.png) |
| `09-engineering/sprint-004/hosted-recovery-390.png` | stays (code) | `hosted.spec.ts` writes it; copy [09/…recovery-390.png](../09-build-and-test-cycle/images/sprint-004-hosted-recovery-390.png) |
| `09-engineering/sprint-004/hosted-runbook.md` | migrated | [11/03](../11-operational-reality-devops-and-user-acceptance/03-release-procedure.md), [11/05](../11-operational-reality-devops-and-user-acceptance/05-rollback-and-recovery.md) |
| `09-engineering/sprint-004/hosted-validation.md` | migrated | [09/10](../09-build-and-test-cycle/10-sprint-004-hosted-candidate.md) |
| `09-engineering/sprint-004/live-result.json` | stays (code) | `live-check.mjs` writes it; copy [09/…live-result.json](../09-build-and-test-cycle/evidence/sprint-004-live-result.json) |
| `09-engineering/sprint-004/validation.md` | migrated | [09/09](../09-build-and-test-cycle/09-sprint-004-assistant-local.md) |
| `09-engineering/sprint-005/assistant-phone-dictation.png` | stays (code) | `assistant.spec.ts` writes it; copy [here](images/assistant-dictation-sprint-005.png) |
| `09-engineering/sprint-005/validation.md` | migrated | [09/11](../09-build-and-test-cycle/11-sprint-005-dictation.md) |
| `10-qa-review/README.md` | migrated | [10/01](../10-document-review-and-release/01-how-review-and-release-work.md) |
| `10-qa-review/sprint-001-review-handoff.md` | migrated | [10/03](../10-document-review-and-release/03-sprint-001-review-handoff.md) |
| `10-qa-review/sprint-003-release.md` | migrated | [10/04](../10-document-review-and-release/04-sprint-003-release-record.md), [11/03](../11-operational-reality-devops-and-user-acceptance/03-release-procedure.md) |
| `10-qa-review/sprint-004-review.md` | migrated | [10/05](../10-document-review-and-release/05-sprint-004-review-record.md) |
| `11-operational-reality/README.md` | dropped | navigation page only; replaced by its ASFG folder README |
| `11-operational-reality/deployment-preflight-2026-09-11.md` | migrated | [11/02](../11-operational-reality-devops-and-user-acceptance/02-release-history.md) |
| `11-operational-reality/production-deployment-2026-09-11.md` | migrated | [11/02](../11-operational-reality-devops-and-user-acceptance/02-release-history.md); build IDs, digests and hashes → [22](22-release-identifiers.md) |
| `11-operational-reality/production-deployment-2026-09-12.md` | migrated | [11/02](../11-operational-reality-devops-and-user-acceptance/02-release-history.md); build IDs, digests and hashes → [22](22-release-identifiers.md) |
| `11-operational-reality/production-environment.md` | migrated | [11/01](../11-operational-reality-devops-and-user-acceptance/01-production-environment.md) |
| `11-operational-reality/production-evidence/build.log` | copied | [11/…/build.log.txt](../11-operational-reality-devops-and-user-acceptance/evidence/r1-2026-09-11/build.log.txt) |
| `11-operational-reality/production-evidence/hosting-deploy.log` | copied | [11/…/hosting-deploy.log.txt](../11-operational-reality-devops-and-user-acceptance/evidence/r1-2026-09-11/hosting-deploy.log.txt) |
| `11-operational-reality/production-evidence/rules-deploy.log` | copied | [11/…/rules-deploy.log.txt](../11-operational-reality-devops-and-user-acceptance/evidence/r1-2026-09-11/rules-deploy.log.txt) |
| `11-operational-reality/sprint-004-hosted-deployment.md` | migrated | [11/02](../11-operational-reality-devops-and-user-acceptance/02-release-history.md); build IDs, digests and hashes → [22](22-release-identifiers.md) |
| `11-operational-reality/sprint-005-hosted-deployment.md` | migrated | [11/02](../11-operational-reality-devops-and-user-acceptance/02-release-history.md); build IDs, digests and hashes → [22](22-release-identifiers.md) |
