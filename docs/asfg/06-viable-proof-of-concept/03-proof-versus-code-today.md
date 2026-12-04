# The proof versus the code today

The proof code was not thrown away. It was hardened and released to production in the same sprint, and Sprint 005 added dictation on top of it. The Assistant in the code today is that proof, grown.
So the Sprint 004 records now describe an early state. This page says where they still match the code at commit `5737a9b` (30 November 2026) and where they don't. Old documents are cited by path at that commit.

```mermaid
flowchart TB
    a["Local proof: simulated and live GPT, 12 Sep 2026"] --> b["Hardened for hosting: owner gate, container, release script"]
    b --> c["Personal production on Cloud Run, Montréal, reported 12 Sep"]
    c --> d["Sprint 005 dictation with gpt-4o-mini-transcribe, reported 13 Sep"]
    d --> e["Code at 5737a9b, 30 Nov 2026"]
    classDef poc fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef later fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class a poc
    class b,c,d,e later
```

*Figure: How the proof (blue) became the production Assistant (grey). Deployment dates are what the operations records report (`docs/11-operational-reality/sprint-004-hosted-deployment.md` and `sprint-005-hosted-deployment.md`); nothing was inspected live for this page.*

## Still true in the code

- **Code shows the proof's limits unchanged.** Messages are 1 to 2,000 characters, replies at most 256 tokens within 30 seconds, one reply at a time, 10 requests a minute, threads kept 30 minutes in memory ([`app.py`](../../../server/app.py), [`store.py`](../../../server/store.py), [`provider.py`](../../../server/provider.py)).
- **Same pins.** React ChatKit 1.6.1 and Python `openai-chatkit` 1.6.5 are still pinned, and the default provider is still simulated ([`run.py`](../../../scripts/chatkit/run.py)).
- **Still walled off from the map.** The system prompt tells GPT it cannot see the life map, and OpenAI is asked not to store responses (`store=False`).

## Where the records and the code disagree

| Sprint 004 record says | Code at `5737a9b` shows |
| --- | --- |
| No dictation in this proof | Dictation is on in the composer, and the server transcribes audio (Sprint 005). |
| Five proposed limits | More limits the records never mention: 10 conversations per owner, 200 in total, 100 items per thread, 1.4 MB per request, the last 20 items sent as context. When each was added is not recorded. |
| Any verified user may chat | In production only the owner's UID may chat; anyone else gets 403. |
| 10 Python tests | Two test files with 18 test functions, some parameterized. They now include dictation and hosting tests. Not run for this page. |
| Screen note: "Refreshing starts a new conversation" | The note now says chats may expire or vanish when the server restarts ([`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx)). |
| Mockup at `06-solution-design-and-architecture/mockups/` | That folder does not exist. At `5737a9b` the mockup is `docs/05-high-level-architecture/mockups/assistant-chatkit.md`, which is due to be deleted with the old tree. |

## Assessment

- **Intended.** The proof was to answer five questions locally and then stop. No Sprint 004 document is a human-approved baseline under ASFG, so "intended" here means "documented".
- **Actual.** The questions were answered, and the code then went on to production. ASFG treats a proof as evidence for a decision, not as production code. The Sprint 004 records show Pablo chose to extend it through a separately reviewed hosted plan. They do not record any review of the proof code against production standards beyond that plan's tasks.
- **Planned.** No Stage 07 work item mentions the proof or follow-up experiments. The sprint registry (`docs/07-planning/sprints/README.md`) lists only Sprint 001, so nothing is known to be planned.
