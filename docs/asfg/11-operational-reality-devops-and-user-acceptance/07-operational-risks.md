# Operational risks and gaps

This is an assessment of how well LifeBuckets can be operated, as of 30 November 2026. It uses repository evidence only: commit `5737a9b`, the September records and the 01 Context package. Nothing was run or inspected live.

```mermaid
quadrantChart
    title Placed by judgement, not measured
    x-axis Unlikely --> Certain or likely
    y-axis Minor impact --> Major impact
    quadrant-1 Act first
    quadrant-2 Prepare
    quadrant-3 Watch
    quadrant-4 Fix soon
    A Live state: [0.72, 0.88]
    B Release source: [0.80, 0.74]
    C Release branch: [0.78, 0.60]
    D Stale records: [0.80, 0.42]
    E Chat widget: [0.28, 0.64]
    F Paid usage: [0.36, 0.40]
    G Test tools: [0.84, 0.14]
    H Example settings: [0.62, 0.27]
```

*Figure: Risks placed by likelihood and impact. The placement is this role's judgement, for discussion.*

## Intended, actual and planned

- **Intended.** No approved ASFG operations baseline exists. The September declaration describes a personal production for one owner, with releases only on Pablo's request ([environment](01-production-environment.md)).
- **Actual.** Four releases are recorded, the last on 13 September 2026. On 30 November 2026 the owner reported that the web app and Google sign-in still work; the serving release, backend, rules and billing are unknown. The ASFG status tool reports no recorded release.
- **Planned.** No current Stage 07 work item covers operations. The sprint registry still lists only Sprint 001. Planned work is therefore unknown.

## Risks

- **A. Live state unknown.** Resources, billing, the serving release and rules may differ from the record. *Proposal:* a read-only inspection, authorized by Pablo, recorded here.
- **B. Release source missing.** Commits `f8c2a48`, `5799be0`, `0d4ccfa` and `a4026bb` are not in this repository. We cannot show what is deployed or rebuild an older release. *Proposal:* recover that history or record the gap; tie future releases to commits here.
- **C. Release script tied to an old branch.** [`deploy.py`](../../../scripts/chatkit/deploy.py) accepts only `codex/sprint-004-chatkit-poc`, yet the R4 backend was released for Sprint 005 by a route no record describes. The next backend release is blocked, or invites an unreviewed workaround. *Proposal:* change the gate under a sprint.
- **D. Records deny deployment.** The README says there is no live deployment, the registry lists one sprint and the ASFG status shows no release. Someone may act on the wrong state.
- **E. Unpinned chat widget.** `chatkit.js` loads from OpenAI's CDN at runtime, so the Assistant can change without a release ([dependencies](../01-context-and-domain-analysis/06-external-dependencies.md)).
- **F. Unmeasured paid usage.** No billing figures, budget alerts or usage records exist. One instance at most limits capacity but is not a spending cap.
- **G. Test tools in the image.** `server/requirements.lock` pins `pytest` and `pytest-asyncio`, and the Dockerfile installs the whole file into the production image.
- **H. Example settings incomplete.** [`.env.example`](../../../.env.example) omits `VITE_CHATKIT_DOMAIN_KEY`, which the production build requires. A fresh setup fails at build time.

Chats held in memory are a known limit, not a risk: they disappear on restart, as the Assistant explains ([recovery](05-rollback-and-recovery.md)). Fixes to code or configuration need an active sprint under ASFG-09; this page proposes them and changes nothing.
