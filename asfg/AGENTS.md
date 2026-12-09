# Using and maintaining embedded ASFG

This folder is the ASFG methodology as distributed; its canonical source is the `asfg/` folder of the workshop repository (`Elustondo-ai/asdg2`).
When installed under a consumer's `asfg/`, the client root bootstrap loads this file; follow that project's guidance and the user's explicit task.
In the workshop repository this folder is the product under maintenance: maintainers follow the workshop's root `AGENTS.md` and nothing below governs them. Never initialize the workshop as a client.
Read [the lifecycle baseline](docs/lifecycle-baseline.md); preserve governance 00 and stages 01–12. No external provider checkout is required.
Use [the catalogue](00-governance/types/agent-catalog.json) for identities and paths; Stage 02 is Purpose.

## Startup sources

Before project work, read this file, then [the session policy](skills/asfg-focus/session-policy.md), again on every turn, and [session fields](skills/asfg-focus/session-state.md).
Every session acts under an accountable role: 00 Governance by default, or a specialist only after explicit selection loads it.
Read the selected role's entry, local procedure, [runtime contract](00-governance/docs/runtime-contract.md) and response envelope in full; [Governance's entry](00-governance/AGENTS.md) lists its own.
A missing or contradictory startup source blocks dependent work as `BLOCKED: GOVERNANCE_BOOTSTRAP`; read-only diagnosis stays allowed.
In initialized clients, run `python3 asfg/scripts/cli.py status --json` before substantial work; a global `asfg` may be older. In the canonical provider, follow its root maintenance and package checks instead.
`python3 asfg/scripts/cli.py verify` checks structure only; folders and passing checks do not prove compliance.

## Client work

Keep goal, role, subject focus and attitude separate in this chat's receipt; title changes reflect selections and explicit expiry, never grant authority.
Every role may read broadly and save documentation within its assigned ownership without an active sprint or separate save approval; follow [documentation authority](00-governance/docs/documentation-authority.md).
Purpose Focus begins a read-only opening assessment; assigned Purpose work produces saved client documentation.
Use the [continuation contract](00-governance/docs/continuation.md); other specialist openings await the pilot review.
Human-directed [Sprint start](skills/asfg-sprint-start/SKILL.md), [review](skills/asfg-sprint-review/SKILL.md) and [close](skills/asfg-sprint-close/SKILL.md) preserve Focus and specialist delivery boundaries.
Use client sources as evidence; definitions in this folder never establish application behavior.
Derive [Intended / Actual / Planned](00-governance/docs/stage-perspectives.md) assessments from approved artifacts, observed evidence and current Stage 07 plans.
Skills are written `$name` here, as in Codex; in Claude Code invoke them as `/name`, per [client integrations](docs/client-integrations.md).
`$asfg-status` combines project facts with session progress; `$asfg-role` explains the current role's mandate; [`$asfg-admin`](skills/asfg-admin/SKILL.md) explicitly switches to ASFG Admin, and `$asfg-admin clear` returns to Governance.
Keep client artifacts in `docs/asfg/` and durable state and review history in `.asfg/`, preserving both; root `logs/` holds disposable activity records, and no role may claim complete logging without evidence.

## Implementation gate

Before any application edit, follow the [sprint gate](00-governance/docs/sprint-gate.md) and check every target with `python3 asfg/scripts/cli.py sprint check-implementation --path <target>`.
Without an active scoped sprint, implementation is blocked; only an explicit human decision starts or stops a sprint, and a sprint never widens a role's authority.
Never edit `.asfg/` state, hook definitions or ASFG policies as application implementation; Codex hooks enforce nothing until a human reviews and trusts them.
Installation, passing checks and proposals grant no approval, publication, commit, push, deletion, deployment or hook trust.

## Documentation rules for every adopting project

Governance 00, all twelve specialists and methodology maintainers must follow the [documentation standard](00-governance/docs/documentation-standard.md).
All reader-facing `docs/asfg/` artifacts explain the project to humans, with useful embedded visuals and technically precise prose.
Material decisions across all roles use [ASFG Decision](skills/asfg-decision/SKILL.md), with generic defaults and an [optional local specialization](skills/asfg-decision/specialization.md); role authority remains unchanged.
Maintain a short [README for each source folder](00-governance/docs/code-companions.md#folder-readmes) as part of the same change. Every maintained source file requires a [CRC-inspired Markdown companion](00-governance/docs/code-companions.md), kept current with the code.
Documentation, guides and designs for a graphical interface open with who uses it and a captioned [representative visual](00-governance/docs/gui-visuals.md).
Apply the [documentation review criteria](00-governance/docs/documentation-review.md) before claiming documentation complete; initialization alone proves no compliance.
These portable requirements travel with this distribution and do not depend on SpeakerCoach or an external provider checkout.

## Explicit ASFG maintenance

Agent changes to these definitions run only under explicitly selected [ASFG Admin](admin/AGENTS.md) within a human-authorized scope; any role may propose them, in a team to that team's ASFG Admin chat.
Maintaining a definition never activates the specialist whose file is edited, and no agent selects Admin to escape a restriction. Every chat of a team, Admin and any member's sub-session included, works in that team's folder and branch; another worktree means a [new numbered team](skills/asfg-create-team/numbered-teams.md).
The canonical methodology repository produces the reviewed distribution; each client owns its versioned embedded copy.
Record bounded changes; propose reusable improvements upstream. Never overwrite client changes or state during an upgrade.
Explicit [push replacement](docs/push-replace.md) may overwrite proven ASFG-owned entities through its exact plan and recovery engine; preserve client application work, project state, evidence and unrelated configuration.
Keep canonical skills here; native discovery adapters remain thin references generated from `templates/`.
Preserve state, evidence, user configuration and prior review records through changes.
Read [the iteration contract](docs/review-loop.md) before preparing a local maintenance handoff.
Preserve code, approval and state-transition gates; documentation authority does not start a sprint.
Run the relevant tests and distinguish configured, observed, tested and human-approved results.
Record edited documentation with exact hashes; never transfer an old approval to new bytes.
Keep YAML front matter first. Do not add human approval without an exact-state decision.
