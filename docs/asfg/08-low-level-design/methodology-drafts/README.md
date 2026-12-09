# Handoff to ASFG Admin: GUI sub-specialists for Detailed design

On 8 December 2026 Pablo asked for this change to the ASFG methodology. Once 03's use cases or 05's architecture have made clear that a project needs a graphical user interface, the Detailed design specialist (ASFG-08) should create two sub-specialists: **UI Model** and **GUI Specs**. UI Model owns the application's states, transitions and their persistence. GUI Specs owns the screens. The guides below are general, for any project. LifeBuckets is only the worked example.

**Status.** ASFG-08 drafted this the same day, at Pablo's request. On 9 December ASFG Admin reported that Pablo approved it in Admin's chat and that Admin installed the three guides and did steps 2 to 4 below. The change is uncommitted on Admin's branch, `claude/jolly-kepler-fb5c1c`. Admin's record is `docs/asfg/07-planning/02.3-review-asfg-three-changes.md`, on that branch. Pablo also set a rule: sub-sessions work in the team's folder, with no worktree of their own. Step 4 of the guide now says so. Not done yet: the standalone ASFG source, and asking 03 or 05 to state whether there is a GUI. Keep this folder until the change reaches Team 001's branch. Team 001's `asfg/` doesn't have it yet.

```mermaid
flowchart LR
    uc["03 use cases or 05 architecture<br/>record that the product has a GUI"] --> s08["ASFG-08 creates<br/>two sub-specialists"]
    s08 --> um["UI Model first:<br/>states, transitions, persistence"]
    um -- "phase and state names" --> gs["GUI Specs:<br/>one spec per screen"]
    um & gs --> b09["09 builds;<br/>03 and 04 align later"]
```

*Figure: When the two sub-specialists start, and the order they work in.*

## The guides to install

| Draft | Covers | Proposed home in the methodology |
| --- | --- | --- |
| [01 When and how](01-gui-sub-specialists.md) | The trigger, who creates them, the order, ownership and coordination | `asfg/08-low-level-design/docs/gui-sub-specialists/README.md` |
| [02 UI Model](02-ui-model-sub-specialist.md) | Deliverables and a brief checklist | `asfg/08-low-level-design/docs/gui-sub-specialists/ui-model.md` |
| [03 GUI Specs](03-gui-specs-sub-specialist.md) | Deliverables and a brief checklist | `asfg/08-low-level-design/docs/gui-sub-specialists/gui-specs.md` |

## Why the drafts are here and not in `asfg/` yet

The write check blocks ASFG-08 from the methodology: `WRITE BLOCKED: protected methodology/control target asfg/08-low-level-design/docs/…`. Methodology files belong to ASFG Admin, under an explicit, bounded maintenance task. So 08 drafted them here, as 11 Operations did with its [guides](../../11-operational-reality-devops-and-user-acceptance/methodology-drafts/README.md).

## To install (ASFG Admin, with Pablo's yes)

1. Copy the three drafts to the homes above, and make them general where they still name LifeBuckets: keep it only as the worked example. Do this in the standalone ASFG source as well, or the next ASFG update may not carry them.
2. `asfg/08-low-level-design/AGENTS.md` (38 lines). Under "Owned responsibility", add one line: when 03's use cases or 05's architecture establish a graphical interface, create the UI Model and GUI Specs sub-specialists, following the guide.
3. `skills/specify-design/SKILL.md` (23 lines). Add a procedure step that checks for that trigger before specifying screens.
4. `tests/acceptance.md`. Add two cases: a product with no GUI creates no sub-specialists, and a GUI established by 03 or 05 creates both, UI Model first.
5. Then remove this folder, or replace it with a pointer.

**Related, for Admin to weigh.** The trigger works best if 03's or 05's contract asks them to state plainly whether the product has a graphical interface. The sub-specialists are sessions acting under ASFG-08's authority, so the role catalogue doesn't change.
**Lessons from the worked example**, 8 and 9 December, while the decisions went through a sprint align:
- The human's answers often reach 08 through the coordinator. 08 sends the same list to both sub-specialists, each reports back to 08, and 08 tells the coordinator once both agree.
- UI Model settles storage and API questions directly with 05, then republishes the names. GUI Specs asks UI Model for names and never invents them.
- 08 keeps its storyboard and phase-rules page in step with both folders, as the one summary for 03, 04 and 07.
**Worked example.** LifeBuckets' storyboard, [pages 28](../28-daily-cycle-storyboard.md) and [29](../29-daily-cycle-phases-and-rules.md), and the two folders the sub-specialists wrote on 8 December 2026: [ui-model](../ui-model/README.md) and [gui-specs](../gui-specs/README.md).
