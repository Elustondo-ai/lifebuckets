# Can the app build the v2 storyboard? A frontend review

This page is for Pablo and 08 Specs. It compares ASFG-08's v2 storyboard proposal of 9 December 2026 with the React app as it stands on `codex/sprint-009-daily-cycle`. For each part it says whether `app/` can build it alone, whether it needs a server or tracker change, or whether it waits for a decision.

**Status.** GUI — React reviewed this on 9 December 2026, reading only. No code changed, and no sprint covers v2. The screen-by-screen notes are in [v2 screen by screen](v2-review-screens.md). GUI Specs is now revising v2 into v2.1, so check this review against v2.1 before planning any code.

<a href="../../08-low-level-design/gui-specs/v2/images/00-storyboard.png"><img src="../../08-low-level-design/gui-specs/v2/images/00-storyboard.png" width="640" alt="MOCKUP by ASFG-08. The v2 master storyboard: the guided day from Before opening to Close, with the bucket page, sub-buckets, menu and tree reachable from any screen."></a>

*Figure: MOCKUP by ASFG-08, not the live app. The v2 storyboard this page reviews.*

## Verdict

The direction fits the app. The four phases stay, so the stored day, the `/api/tracker/cycle` moves and Close's checks don't change. Most new screens show data the app already reads: each row's Status, today's square, Current Focus and sub-buckets. Two parts are structural, not cosmetic:

1. **Planning A to G needs local-first saving first.** Each tap is one write plus one full tracker read ([`setColor` in client.ts](../../../../app/data/client.ts)), and the server allows 30 requests a minute per user ([`RateLimiter`](../../../../server/tracker.py)). That makes 15 taps a minute. Planning 20 buckets to green takes 40 taps, so the rate-limit error PME saw is expected, and guided planning would make it worse.
2. **A menu that never moves the day needs a separate screen model.** Today the stored phase picks the screen ([DailyCycle.tsx](../../../../app/features/daily-cycle/DailyCycle.tsx)), at one URL. I propose a layout route that holds the session, with child routes for the bucket page, the tree and the planning steps. Back, Return and scroll then come from React Router, whose scroll restoration [root.tsx](../../../../app/root.tsx) already turns on.

## What depends on what

```mermaid
flowchart LR
    subgraph app["app/ alone"]
        nav["Menu, routes, Return"] --> page["Bucket page, sub-buckets"]
        plan["Overview, A to G"]
        small["Names, sub-step line, Do links"]
    end
    subgraph srv["Needs a server or tracker change"]
        sync["Batched writes, 429 backoff"]
        data["Feel sliders, reflection, outcomes"]
    end
    colors{"Concern and Act colors"}
    sync --> plan
    colors --> plan
    page --> think["Detailed thinking"]
    data --> think
```

*Figure: Arrows point from a prerequisite to what needs it. Detailed thinking needs both the bucket page and new stored fields.*

## Suggested build order

1. Local-first saving and the sync chip, with 05's design and a batched write route from 09 Coding.
2. The screen model: layout route, menu, a bucket page showing the fields we already have, the tree as its own screen, and names in Do and the tree that open the bucket page.
3. Planning: the overview, then A to G with Concern and Act once Pablo settles their colors.
4. Feel sliders, detailed-thinking outcomes, reflection, Awareness and the assistant bar, each after its data contract exists.
