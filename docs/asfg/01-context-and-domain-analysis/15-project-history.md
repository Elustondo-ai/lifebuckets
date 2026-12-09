# How LifeBuckets got here

LifeBuckets went from a pasted product idea to a deployed personal app in four days of agent-run sprints in September 2026. Two months later it was moved into a new repository and put under ASFG.
Knowing this history explains why the documents, the code and the Git history do not line up.

```mermaid
flowchart LR
    subgraph sep["September 2026: four sprint days"]
        direction TB
        d1["2026-09-10<br/>SDLC2 adapted from AI Shop<br/>Product baseline assembled<br/>Sprint 001 planned"]
        d2["2026-09-11<br/>Sprint 001 map tested locally<br/>Sprint 002 local color editing<br/>Personal production deployed"]
        d3["2026-09-12<br/>Sprint 003 category matrix deployed<br/>Sprint 004 GPT Assistant deployed"]
        d4["2026-09-13<br/>Sprint 005 dictation deployed"]
        d1 --> d2 --> d3 --> d4
    end
    subgraph later["Later: repository and methodology"]
        direction TB
        d5["2026-09-29<br/>Stage index pages marked AI-MODIFIED"]
        d6["2026-11-03<br/>New repository from a corporate baseline<br/>Earlier Git history not carried over"]
        d7["2026-11-23<br/>ASFG 0.3.0-pilot.4 installed<br/>SDLC2 references retired"]
        d8["2026-11-30<br/>Team 001 context package"]
        d5 --> d6 --> d7 --> d8
    end
    sep --> later
    classDef sprint fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef repo fill:#ede9fe,stroke:#6d28d9,color:#1f2937
    class d1,d2,d3,d4 sprint
    class d5,d6,d7,d8 repo
```

*Figure: Blue boxes are the September sprint days; purple boxes are later events in the repository and the methodology. The September dates come from sprint plans, evidence and operations records, all written by agents. The later dates come from this repository's Git log and `.asfg/project.json`.*

## The product baseline

The product baseline (`docs/reference/product-baseline.md`, commit `5737a9b`) was assembled on 2026-09-10 from two inputs. One was a GPT suggestion pasted into an agent task. The other was the [Sprint One implementation guide](https://docs.google.com/document/d/1pyZGVL2YqpmdxDQg9-55JttuikpwEiBwciVU5AyCSfc/edit), which holds the full taxonomy, images and project links. The guide's images were never inspected, and the guide was not read for this package.
Three of its "interpretation boundaries" have since been overtaken:

- The Firebase project was then only "a supplied target, not an approved environment". Since 2026-09-11 the records report it as personal production holding real owner data.
- Editing and day closing were conditional. Editing arrived as local-only colors in Sprint 002. Sprint 006 moved both into the user's tracker, with Close day blanking the Day column, and the daily cycle proposed for Sprint 009 would redesign closing.
- The guide's agreed layout was "source-reported agreement". Sprints 001–003 built it and then changed it, for example the row order in LB-004.

## The methodology lineage

The adaptation record (`docs/reference/methodology-adaptation.md`, commit `5737a9b`) shows that SDLC2 was copied from the AI Shop repository at commit `a13c2c5`. It kept human commit approval, separate Plan and Tasks reviews, component-scoped work, end-to-end proof and environment separation. Those habits are visible in the code: gated deploy steps, fixtures that run only on emulators, and a pinned production project.
ASFG replaced SDLC2 in November 2026. The old folders were kept, and AGENTS.md maps them to ASFG stages "by purpose".

## Gaps this history leaves

- The September commits and branches are not in this repository, so evidence cannot be tied to code ([provenance](11-sources-and-provenance.md)).
- Twelve old stage index pages carry an `AI-MODIFIED - 2026-09-29` marker with no record of what changed. *Inferred:* possibly the folder renames that broke links and the taxonomy path.
- Two old index pages link to files that are missing: `03-system-model-and-use-cases/system-model.md` and `06-proof-of-concept/screen-and-offline-proof.md`.
- AGENTS.md says old folder 05 is the proof of concept and 06 holds architecture. The actual folders are `05-high-level-architecture` and `06-proof-of-concept`.

Sources: migrated from `docs/reference/product-baseline.md` and `docs/reference/methodology-adaptation.md` at commit `5737a9b`, cross-checked against the Git log and the sprint records.
