<!-- ASFG:BEGIN bootstrap-v2 -->
## ASFG bootstrap
This project uses the ASFG methodology embedded in `asfg/`. ASFG setup generates this block; edit only outside its markers.
Before any project work, read and follow `asfg/AGENTS.md` and every startup source it requires.
If a required source is missing or contradictory, stop dependent work and report it; read-only diagnosis stays allowed.
Shared ASFG rules live under `asfg/`; project-owned guidance follows this block.
<!-- ASFG:END -->

# LifeBuckets agent instructions

LifeBuckets uses the ASFG methodology embedded in `asfg/`; the ASFG bootstrap block above is the governance entry point.
The project artifacts in `docs/01-` through `docs/12-` remain here, with their existing folder names.

## Start a session

- Follow the ASFG bootstrap block above: read `asfg/AGENTS.md` and every startup source it requires before project work.
- Read the ASFG lifecycle model and the stage rules relevant to the requested step before producing or changing its artifacts.
- If a required ASFG source is missing or an ASFG rule conflicts with LifeBuckets configuration, identify the gap before relying on it. Do not reconstruct deleted governance from memory.
- ASFG roles and skills load in Claude Code as `/asfg-*` skills (specialists via `/asfg-focus`); verify they are callable here before claiming a specialist is active.

## LifeBuckets configuration

- Integration branch: `dev`. Stable branch: `main`. Sprint branch pattern: `codex/sprint-NNN-short-name`.
- The existing `docs/01-` through `docs/12-` folder labels are historical. Map artifacts to ASFG stages by purpose, not number: LifeBuckets `05` is Proof of Concept (ASFG stage 06), while LifeBuckets `06` includes architecture (ASFG stages 05 and 08). Do not rename folders as part of a sprint.
- The LifeBuckets sprint registry is `docs/07-planning/sprints/README.md`. Check live Git and actual evidence because its recorded status may be stale.
- Record project-specific environments, commands, scope, acceptance and operational evidence in LifeBuckets. Consult ASFG governance for methodology rules.
