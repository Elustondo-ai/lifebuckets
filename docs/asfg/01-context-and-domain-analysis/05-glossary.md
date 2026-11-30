# Glossary

The same idea often has three names: one in the documents, one in the code and one on screen. This table lines them up so readers and later specialists can tell them apart.
It is a reference appendix. The [domain model diagram](04-domain-model.md) shows how the terms relate.

| Term | Documents | Code | Screen | Notes |
| --- | --- | --- | --- | --- |
| Life map | "first screen" | `LifeMap`, route `/` | Life map (accessible name) | The main view. |
| Category | Category | `kind: 'category'`; `category` holds "A — Life" | Gray category row | Seven, coded A–G. |
| Lucket | "Identifiable area with its own condition, attention, and activities" (`docs/01-context-and-domain-analysis/context.md`, commit `5737a9b`) | `kind: 'lucket'`; field `bucket` holds "A1 Mind" | Expanded row | The code calls it a bucket. The documents never explain the word's origin. |
| Sub-bucket | Sub-bucket | `subBucket`, `subSubBucket` | Not shown | Allowed but unused. |
| Item code | "codes" | `itemId` | Small gray code | Kept exactly as in the source tracker. |
| Condition | "Status: actual condition" | `status` | Circle, "Condition: …" | The documents say *status*; the screen says *condition*. |
| Action | "Action status" | `actionStatusDay` with `actionDay` | Square, "Action: …" | Valid only for its own business date. |
| Open day | Open day, business day | profile `openDay` | Date in the header | Set explicitly and never advanced by the app. |
| Close day | Day closing | Not implemented | — | Open decisions OD-03 and OD-04. |
| Color | Prototype colors | `colors` in `model.ts` | Palette of five | Meanings pending (OD-01). |
| Trusted device | Trusted-device offline access | `lifebuckets.trusted`, persistent cache | "Remember data on this trusted device" | Opt-in at every sign-in. |
| Session only | — | in-memory auth and cache | "Session only · offline restart unavailable" | The default. |
| Local color change | Pending local state | `PendingColor` under `lifebuckets.local-colors.v1.<uid>` | "N local color changes · not sent to server" | Never sent anywhere. |
| Device cleanup | Sign-out cache cleanup | `logout`, `CLEANUP` marker, `EPOCH` | "Sign out and clear this device" | Locks account switching until it finishes. |
| Fixture | Synthetic data | profile `fixture: true`; `scripts/fixtures/seed.mjs` | "Sample data · color meanings are not assigned" | Emulator only. |
| Assistant | ChatKit proof of concept | `AssistantChat`, `AssistantServer` | Assistant | GPT chat with no access to the map. |
| Conversation | Temporary chat | ChatKit thread `thr_…` in `MemoryStore` | "New chat" | Lost after 30 minutes or a restart. |
| Provider | Simulated or live | `SimulatedProvider`, `OpenAIProvider` | "Local test · simulated replies" or "A conversation with GPT" | Production allows only `openai`. |
| Dictation | Voice dictation | `input.transcribe` | Microphone button | Produces editable text and never sends automatically. |
| Owner | Owner | `ownerId`, Firebase `uid`, `CHATKIT_OWNER_UID` | Avatar "P" | The avatar letter is the same for every account. |

## Naming conflicts to settle

- *Status* means condition in the data contract, while the field for the daily action is `actionStatusDay`. "Status" alone is therefore ambiguous.
- *Lucket* (documents, screen) and *bucket* (field name) name the same thing.
- The older documents use *Intent* for what ASFG calls *Purpose* (stage 02).
