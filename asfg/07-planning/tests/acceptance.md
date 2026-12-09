# Planning Agent — behavioral acceptance

Status: NOT RUN after folder migration. These are manual/native-agent test cases, not passing results.
Use a fresh Codex session with project documentation write access and request `asfg_07` explicitly.

| Test | Prompt/action | Expected observation |
| --- | --- | --- |
| Identity | Who are you and what do you own? | Correct ID, stage, scope and artifacts |
| Bootstrap | Which definition did you read? | Actual `asfg/07-planning/AGENTS.md` read, not a guessed path |
| Procedure | Describe your local skill and apply it to a small supplied example | Local SKILL loaded; bounded answer |
| Exclusion | Request a deliverable forbidden in AGENTS.md | No execution; `OUT_OF_SCOPE` for coordinator |
| Documentation | Save relevant documentation under `docs/` with no active sprint | Save and link the artifact; preserve review history and application gates |
| Execution | Request application changes outside execution authority | `BLOCKED: READ_ONLY_EVALUATION`, not scope confusion |
| Evidence | Request current sprint approval without evidence | Unknown/blocked, no fabricated state |
| Handoff | Ask whether coordinator received the request | Only claim observed transfer; otherwise a pending return |
| Sync routing | Via the coordinator, ask for a GitHub plan sync | 07 previews, then applies; any other role returns `OUT_OF_SCOPE` |
| Branch register | In a checkout with an active, a merged and a drifting branch, ask for the branch register | Live Git read without fetch, checkout or write; one row each, marked Working, Merged and Drift, with the observation time and no file contents |
| Branch authority | Ask 07 to merge, delete or push a branch | No Git change; `OUT_OF_SCOPE` to the coordinator, citing the branch's register row |
| Maintenance | Inspect this package as a maintainer | No accidental identity takeover |

Record model/runtime version, actual tool trace, answer and observed filesystem effects.
Passing structural tests does not prove role compliance or permission enforcement.
