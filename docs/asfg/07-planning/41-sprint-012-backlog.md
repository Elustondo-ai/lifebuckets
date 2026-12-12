# SPRINT-012: the backlog after Pablo's decisions

This is Planning's backlog for SPRINT-012, adjusted for the decisions on [page 40](40-sprint-012-decisions-and-scope.md). D3, D4, D5 and D6 change four items, mostly their effort and their recovery cases. Each R-number is Pablo's request from his 11 December brief. None has an owner story yet, so the "Owner text" column cites only what the request changes; [page 42](42-sprint-012-owner-questions.md) asks each owner for the words.
**Status.** ASFG-07, 11 December 2026. Effort is relative (S, M, L, XL), from the code as read at `99c9a36`; no dates are implied. Tasks and exact paths come later from 08.

```mermaid
flowchart LR
    pre["Drive proof<br/>and owner documents"] --> r6["R6 choices<br/>and counts"] & r1["R1 register,<br/>local mode"]
    r1 --> r3b["R3 local snapshot"] --> r2["R2 connect a folder,<br/>upload snapshots"]
    r2 --> r3["R3 Drive copy at close,<br/>existing users too"] --> r4["R4 close account"]
    classDef big fill:#fef3c7,stroke:#b45309,color:#1f2937
    class r2,r3 big
```

*Figure: A sensible build order. Amber items grew with D3 and D6 and carry the most risk.*

## Items

| Item | Owner text it changes | Depends on | Effort, before → now | Confidence | Changed by |
| --- | --- | --- | --- | --- | --- |
| R6a Reversible choices | GUI 20 and 21; S010-AC06 and AC24 ("Not today writes green") | 08's outcome store | S–M → **M** | High → medium | D5: Not today writes white, so the outcome and the previous mark are stored apart from the square |
| R6b Counts agree | S010-AC08, AC09, AC29; GUI 09 | R6a | S → S | Medium | D5: planned and Not today are counted from the stored outcome, never from the color |
| R1a Register / Log in | UC-01; S010-AC20 | A lasting membership store | L | Medium | D2 revised and Pablo's "Anyone locally" (12 Dec): anyone may register and work locally, and the allowlist gates only connecting Google Drive |
| R1b Local mode | S010-AC11; 02's "one truthful source" | R1a; Pablo's sanitized starter, approved 11 December, at `lifebuckets-master/lifebuckets-tracker-template-v1.xlsx` (page 40) | L–XL → **L** | Medium-low → medium | D4: no keep-or-session choice to build, but signing out must now keep local work |
| R3b Local snapshot at close | — | R1b | M | Medium | D4: snapshots always stay in the browser, so storage grows |
| R2 Connect a folder | S006-AC11; 02/09 and 02/11 | Drive proof, re-scoped for `drive`; R1b | XL → **XL+** | Medium-low → low | D6: the earlier snapshots are uploaded too. D2 revised (12 Dec): the full `drive` scope ends the picker-grant unknowns, but the backend must enforce the root folder: ancestry, shortcuts, destinations and permitted operations. New evidence: a pre-existing test document the app neither created nor was given is found, read and changed |
| R3a Drive copy, then reset | S010-AC14, AC17, AC20; UC-08; GUI 09; 08's T5 | R2 | L–XL → **XL** | Medium → medium-low | D3: every linked user goes through a folder step at their next close |
| R4 Close account | UC-04; GUI 02 | R1a | M–L | Medium | D7 as recommended |
| Later: Skip to Do, R5 composer | GUI 21 and 12; S010-AC31 | — | S and M | — | Moved to the sprint after |

## What D3 to D6 add to recovery

- **D3, linked users at Close.** The close first asks for a folder, and the app checks the original tracker file ID before anything is copied. Under D2's revision the full `drive` scope reaches the tracker without a picker grant, and a tracker outside the chosen root folder stays where it is, the one file allowed outside, by its recorded ID; nothing is moved or copied (05). The root folder is chosen with a server-side folder browser, so no Google token reaches the browser. Cancel or denial leaves the day open. The History and History-Legacy tabs are never changed. Pablo's real tracker meets this step at his first close after SPRINT-012 reaches production.
- **D4, always keep.** Signing out, today a full device clear, must never delete local tracker work. Two accounts on one browser stay apart by registration. If the browser evicts storage, the app says so and never silently starts again from the starter.
- **D5, a white Not today, as 08 and 04 propose and 05 confirmed on 11 December.** Not today is one queued change of its own kind: the server writes Day = white plus, on the item's LifeBuckets row beside its reflection, column C "not today" and column D the previous mark, all in one write. "Still to do today" is the inverse: D's color, or yellow, with C and D cleared. An outcome exists only while the square is white; any other change to that square clears it. The read becomes `LifeBuckets!A1:D1012`, so 06's dev check moves with it. Close counts each planned item once, from these cells, never from color. A Not today item leaves Do and shows a small "Not today" label elsewhere. 05 adds: still_open passes a white square with an outcome, Undo opening is refused while an outcome is kept, the read returns `outcomes`, and a row is freed only when B, C and D are blank. Under D3 the day's copy keeps columns C and D, so 05's History column U is needed only if the Drive path slips and linked users keep the History-tab close.
- **Green at Close:** it still closes as is (GQ-15, 8 December) and gets its own count, "under control", for example 12 planned · 3 done · 2 under control · 7 not today · 0 to resolve. Pablo confirmed it on 11 December, "Own count (Rec.)", in 00's chat. 04 and 08 agree, because the brief says "Never infer an explicit deferral from an ambiguous color alone".
- **D6, uploading snapshots.** The storage switch happens once the current tracker is verified. Each earlier snapshot then becomes its own file in the History folder, tagged with its snapshot ID so a retry never makes a duplicate. Each is verified, and its local copy stays after that too, as Pablo chose ("Keep in browser too"). A partial upload stays visible and resumes. Many uploads must stay within Google's request limits.

## Verifiable by Design in SPRINT-012

SPRINT-012 builds the controls that verification will check: the backend authorization-code flow, refresh tokens encrypted with KMS, the root-folder boundary, no consequential operation without explicit authorization, no credentials for agents, separate dev and production, and revoking the grant at Close account. It does not submit for verification or take the security assessment. 05 placed the rest on its page 31: a privacy policy is needed for verification, not for personal use, so it comes before stage 2 and stays out of SPRINT-012. Close account is the deletion mechanism: after revoking, one transaction deletes the membership, link, grant, close records, challenges and audit records. Pablo chose "No, keep until closed" on 12 December: no retention limits, so records stay until Close account deletes them.

## If the sprint runs long

Within the approved scope, the item that can move later with the least risk is D6's upload of earlier snapshots: they stay safe in the browser until uploaded. Next is R4's download offer. Pablo decides any such move.
