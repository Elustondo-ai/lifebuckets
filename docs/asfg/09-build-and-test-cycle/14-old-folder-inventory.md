# Old-folder inventory

This appendix records what happened to each of the 46 files in the two old build and test folders, as they stood at commit `5737a9b`. It lets whoever deletes those folders check that nothing worth keeping is lost.
The picture of where the material went is in the [migration record](12-migration-record.md); the code that still uses these folders is in [before the old folders go](13-before-the-old-folders-go.md).

**Decisions:** *migrated* means rewritten into a page here; *copied* means the bytes are in `images/` or `evidence/`; *cited* means a page names the file by path and commit; *not migrated* gives the reason.

## `docs/09-build-and-test/` (32 files)

| Files | Decision |
| --- | --- |
| 6 records: `sprint-001-setup`, `-delivered-scope`, `-test-report`, `sprint-002-report`, `sprint-003-validation`, `production-config-progress` | Migrated into pages 03 and 05–08 |
| `README.md` | Not migrated: navigation only |
| `sprint-001-evidence/collapsed-420.png`, `source-sha256.txt`, `dependency-audit.json` | Copied |
| `sprint-001-evidence/browser-run.log`, `rules-run.log`, `offline-restart.png` | Cited |
| `sprint-001-evidence/expanded-320.png`, `expanded-1440.png` | Not migrated: the original green design; 08 Detailed Design keeps the later expanded view |
| `sprint-001-evidence/runtime-audit.json` | Not migrated: its result, no runtime findings, is stated on the Sprint 001 page |
| `sprint-002-evidence/palette-320.png`, `source-sha256.txt` | Copied |
| `sprint-002-evidence/browser-run.log`, `rules-run.log` | Cited |
| `sprint-002-evidence/collapsed-420.png`, `expanded-320.png`, `expanded-1440.png`, `offline-restart.png` | Not migrated: same views as Sprint 001, superseded by Sprint 003 |
| `sprint-003-evidence/boundaries-320.png` | Copied |
| `sprint-003-evidence/` six other screenshots | Not migrated here: the browser tests overwrite them on every run. 01 Context copied `collapsed-420.png` and 08 Detailed Design `expanded-320.png` |
| `production-config-evidence/browser-run.log` | Cited |

## `docs/09-engineering/` (14 files)

| Files | Decision |
| --- | --- |
| `README.md` | Not migrated: navigation only |
| `sprint-004/validation.md`, `hosted-validation.md`, `README.md` | Migrated into pages 03, 09 and 10 |
| `sprint-004/hosted-runbook.md` | Not migrated here: 11 Operations migrated it into its release procedure |
| `sprint-004/live-result.json`, `assistant-live-phone.png`, `hosted-recovery-390.png` | Copied |
| `sprint-004/assistant-phone-chat.png`, `assistant-desktop-chat.png`, `hosted-recovery-1440.png` | Cited |
| `sprint-004/assistant-phone-welcome.png` | Not migrated: the Sprint 005 screenshot shows the same welcome state |
| `sprint-005/validation.md` | Migrated into page 11 |
| `sprint-005/assistant-phone-dictation.png` | Copied |

Nothing here is a reason to keep the old folders, except the code dependencies listed on the previous page.
