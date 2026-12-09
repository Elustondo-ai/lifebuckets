# Glossary

The same idea often has three names: one in the documents, one in the code and one on screen. This table lines them up so readers and later specialists can tell them apart.
It is a reference appendix. The [domain model diagram](04-domain-model.md) shows how the terms relate. Corrected on 8 December 2026 against the code at `2cf4df1`; older names are kept where readers will still meet them.

| Term | Documents | Code | Screen | Notes |
| --- | --- | --- | --- | --- |
| Life map | "first screen" | `LifeMap`, route `/` | Life map (accessible name) | The main view. |
| Tracker | Google Sheets tracker | `Tracker`, `/api/tracker` | "Link your tracker" | The user's own sheet, the map's only source since Sprint 006. |
| Daily tab | Daily | `Daily!A1:M1000` | The map's rows | One row per category, bucket or sub-bucket, in sheet order. |
| Category | Category | `level: 'category'` | Category row | Seven in Pablo's tracker, coded A–G. |
| Lucket | "Identifiable area with its own condition, attention, and activities" (`docs/01-context-and-domain-analysis/context.md`, commit `5737a9b`) | `level: 'bucket'`, field `bucket` | Bucket row | The code calls it a bucket. The documents never explain the word's origin. |
| Sub-bucket | Sub-bucket | `level: 'sub-bucket'` | Rows under a bucket | Shown since Sprint 006; a tap opens or closes them. |
| Item code | "codes", Item ID | `itemId` | Small gray code | Kept exactly as in the tracker; must be unique. |
| Condition | "Status: actual condition" | `status` | Circle | The sheet says *Status*; older screens said *condition*. |
| Action | "Action status" | `actionStatusDay` | Square | Action Status - Day: belongs to the open day. |
| Current Focus | Current Focus | `currentFocus` | Line under a row | Read-only on the map. |
| Open day | Open day, business day | `openDay`, `LifeBuckets!B1` | Date in the header | Opened on first load if none is open. Proposed for Sprint 009: only by tapping Open today. |
| Close day | Day closing | `/api/tracker/day/close` | Close day | Blanks the Day column, keeps no copy. Proposed for Sprint 009: History backup first, and final. |
| Color | Prototype colors | `colors` in `model.ts` | Palette of five | 2 blue, 1 green, 0 white, −1 yellow, −2 red; blank shows white. |
| Link | Self-serve linking | `links/{uid}` in `lifebuckets-links` | "Link a different tracker" | Stored only if the verified Google email owns the sheet. |
| Trusted device | Trusted-device offline access | `lifebuckets.trusted`, `lifebuckets.tracker-cache.v1.<uid>` | "Remember data on this trusted device" | Keeps the last tracker for read-only offline use. |
| Session only | — | in-memory auth, no saved copy | "Session only · nothing kept on this device" | The default. |
| Local color change | Pending local state | `lifebuckets.local-colors.v1.<uid>` | — | Retired in Sprint 006; old entries are erased at sign-out. |
| Device cleanup | Sign-out cache cleanup | `logout`, `CLEANUP` marker, `EPOCH` | "Sign out and clear this device" | Locks account switching until it finishes. |
| Fixture | Synthetic data | `scripts/fixtures/seed.mjs`, `SimulatedTracker` | — | Local runs only; production refuses the simulated tracker. |
| Assistant | ChatKit proof of concept | `AssistantChat`, `AssistantServer` | Assistant | GPT chat with no access to the map. |
| Conversation | Temporary chat | ChatKit thread `thr_…` in `MemoryStore` | "New chat" | Lost after 30 minutes or a restart. |
| Provider | Simulated or live | `SimulatedProvider`, `OpenAIProvider` | "Local test · simulated replies" or "A conversation with GPT" | Production allows only `openai`. |
| Dictation | Voice dictation | `input.transcribe` | Microphone button | Produces editable text and never sends automatically. |
| Owner | Owner | Firebase `uid`, `CHATKIT_OWNER_UID` | Avatar initial | Each user owns their tracker; only the configured owner may use the Assistant. |

## Naming conflicts to settle

- *Status* means condition in the sheet and the code, while the daily action is Action Status - Day (`actionStatusDay`). "Status" alone is therefore ambiguous.
- *Lucket* (documents) and *bucket* (code, sheet) name the same thing.
- The older documents use *Intent* for what ASFG calls *Purpose* (stage 02).
