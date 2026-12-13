# Moving into a new tracker: when LifeBuckets didn't make the one it found

LifeBuckets now reads and writes the tracker it made through the user's own file permission, and that permission can't reach a tracker LifeBuckets didn't make. So when it finds such a tracker, it offers to make a new one, put it in the user's folder and copy the work into it, leaving the old one exactly as it is. That one step gives each Close day a full copy and keeps LifeBuckets working from a file it made for the user. It also covers a D3 tracker outside the folder.

**Status.** New on 13 December 2026 for SPRINT-013 planning, from 05's revised [page 41](../../05-high-level-design-and-architecture/41-sprint-013-components-and-routing.md) (SHA-256 `d9ff05f0f28f`) and [page 42](../../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md) (`c59ed0540827`), after 11's quota finding. The move is 05's recommendation, drawn as the default and **Proposed**. Whether to offer it is Q9, **Open for Pablo**; his own tracker is one LifeBuckets didn't make, so he would see this screen first. Pablo authorized SPRINT-013 to start on 13 December ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)); no Picker is involved. This is a proposed screen: not reviewed, and not built. The copy avoids S013-AC14's banned words.

```mermaid
flowchart LR
    f["A tracker LifeBuckets<br/>didn't make: found or D3"] --> o["Offer: Move into<br/>a new tracker"]
    o -->|"Not now (Open)"| p["Drive work waits"]
    o --> m["Make the new tracker,<br/>place it in the folder"] --> c["Copy buckets, past rows,<br/>today's marks"] --> k["Read back<br/>and match"] --> s["Switch"] --> d["Done: the old one<br/>untouched"]
    k -->|"no match"| x["Nothing switched;<br/>the old one still used"]
    c -->|"interrupted"| r["Continue: reuse the<br/>new tracker"]
```

*Figure: The move. The new tracker must match before anything switches, and the old one is never changed, moved or deleted.*

## When it shows

- **At the finish of the four steps** ([page 35](35-checking-the-folder-and-file-creation.md)): a tracker found in the folder. This replaces page 28's "Use this tracker"; page 28's "Create a new tracker from this browser" stays as the other choice there.
- **After moving a full-Drive grant** ([page 36](36-why-both-permissions-and-recovery.md)): after steps 2 to 4, a recorded tracker LifeBuckets didn't make, adopted inside {folder} or D3 outside it.

## The offer

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 1 | Heading | LifeBuckets found your tracker "{name}". | – |
| 2 | Why | LifeBuckets works best from a tracker it made for you. Then each day's saved copy is a full copy, with its formatting and formulas. | Never names the technical reason |
| 3 | What happens | LifeBuckets makes a new tracker, "{new name}", and puts it in {folder}. It copies in your buckets, your past rows, and today's marks and reflections, then uses only the new one. | Which tabs exactly is **for 05**. {new name} is "LifeBuckets", or, if a file in {folder} already has that name, "LifeBuckets {date}" (Proposed, for 05) |
| 4 | What stays | "{name}" stays exactly as it is. LifeBuckets won't change, move or delete it. You can keep it, rename it or delete it yourself. | Nothing more is promised |
| 4a | D3 only | "{name}" is outside {folder}. Once the move is done, LifeBuckets will no longer open it. | Replaces the old wording about moving the tracker into the folder with its ID |
| 5 | Buttons | **Move into a new tracker** · Not now | The move is user-started, so it joins [page 33](33-consequential-operations.md)'s first table |
| 5a | Not now | Proposed: "Until you move it, LifeBuckets can't save to your tracker in Google Drive. Your work waits in this browser." | **Open, for 05:** probably Drive work pauses, as page 36's bands do, with this offer in a band to come back to |

## The move

A progress list with ◷, ✓ and ✕, read politely, as on page 28: "Making "{new name}" and placing it in {folder}", "Copying your buckets and past rows", "Copying today's marks and reflections", "Checking the new tracker", "Switching to "{new name}"". The new tracker is read back and must match the old one, as page 28's check does, before anything switches. From the copying to the switch, marks and phase buttons pause behind "Moving your tracker…". Which identity reads the old tracker during the move, above all a D3 one outside {folder}, is **for 05**.

- **Failed:** "The move didn't finish. Nothing switched, and LifeBuckets still uses "{name}"." with **Try again** and Not now.
- **Interrupted:** "Moving your tracker didn't finish. "{name}" is unchanged. Continuing uses the new tracker already made, so you never get a second one." with **Continue the move** and Cancel. Cancel stops the move. LifeBuckets never deletes what it made; the half-made tracker is tagged, and a later move reuses it.
- **Done:** "Your tracker is now "{new name}" in {folder}. The old one, "{name}", is untouched." with **Open in Google Sheets ↗** and Continue.

## Q9, Open for Pablo

- **Recommended (05):** offer the move, as drawn here.
- **Alternative:** keep using the found tracker through the integration account. Close copies would then hold values only, without formatting or formulas, and every call would share one quota, so it works only at very small scale. It is not a button in the main flow; if Pablo chooses it, this page is redrafted.
