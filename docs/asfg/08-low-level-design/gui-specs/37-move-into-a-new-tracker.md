# Moving into a new tracker: when LifeBuckets didn't make the one it found

LifeBuckets now reads and writes the tracker it made through the user's own file permission, and that permission can't reach a tracker LifeBuckets didn't make. So when it finds such a tracker in the user's folder, it offers a one-time move: it makes a new tracker, puts it in the folder and copies everything into it, leaving the old one exactly as it is. If the user says Not now, the old tracker keeps working, and the offer comes back at each Close day. A tracker outside the folder is never read: the user first moves or copies it into the folder.

**Status.** New on 13 December 2026 for SPRINT-013, updated on 14 December for Pablo's Q9 and Q9b answers. **Confirmed by Pablo** on 13 December ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): the one-time migration into a new tracker, keeping "relevant data, formulas, formatting, history and spreadsheet functionality", with the result validated and the original untouched (Q9); and no reading of any file outside the folder, so the user moves or copies the tracker in first (Q9b). 04's S013-AC04 follows them. The states are UI Model's [page 33](../ui-model/33-copying-into-a-new-tracker.md); its texts are placeholders, and this page gives the copy. The design is 05's [page 41](../../05-high-level-design-and-architecture/41-sprint-013-components-and-routing.md), [page 42](../../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md) and [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md); how the copy keeps formulas and formatting is 05's [page 49](../../05-high-level-design-and-architecture/49-sprint-013-adopted-tracker-migration.md), and no screen depends on the method. The wording is **Proposed** by GUI Specs. This is a proposed screen: not reviewed, and not built. The copy avoids S013-AC14's banned words.

```mermaid
stateDiagram-v2
    direction LR
    offer --> creating: Move into a new tracker
    offer --> kept: Not now
    kept --> offer: the next Close day
    creating --> copying: new tracker made and in the folder
    copying --> verifying: everything copied
    verifying --> copying: no match, or the old one changed, once
    verifying --> switching: read back and matched
    switching --> done: the new tracker is in use
    copying --> stopped: a step fails
    verifying --> stopped: changed_during_copy
    stopped --> creating: Try again, no second tracker
```

*Figure: UI Model's states. The old tracker is only ever read, inside the folder, and never changed, moved or deleted. Until the switch, the live tracker stays where it was: the old one, or this browser at connect.*

## When it shows

- **At the finish of the four steps** ([page 35](35-checking-the-folder-and-file-creation.md)): a tracker found in the folder that LifeBuckets didn't make. This replaces page 28's "Use this tracker"; page 28's "Create a new tracker from this browser" stays as the other choice there. A tracker LifeBuckets made before is reused, with nothing copied (Pablo's Q9; S013-AC04).
- **After moving a full-Drive grant** ([page 36](36-why-both-permissions-and-recovery.md)): a recorded tracker LifeBuckets didn't make. A D3 tracker outside {folder} goes through page 36's `tracker-outside` step first, where the user moves or copies it in.
- **At each Close day after Not now**, until the user moves into a new tracker. Not now has no end date.

## `offer`

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 1 | Heading | LifeBuckets found your tracker "{name}". | – |
| 2 | Why | LifeBuckets works best from a tracker it made for you. Then each day's saved copy is a full copy, with its formatting and formulas. | Never names the technical reason |
| 3 | What happens | LifeBuckets makes a new tracker in {folder} and copies everything from "{name}" into it: your buckets, past days, formulas and formatting. It checks the copy matches before switching, and adds one tab at the end, "About this migration". | Pablo's Q9 terms, **Confirmed by Pablo**. Nothing is deleted, so the new file's default tab is kept, renamed "About this migration" and placed last (05's page 49). The new tracker is named "LifeBuckets", or, if a file in {folder} already has that name, "LifeBuckets {date}" (Proposed, for 05) |
| 4 | What stays | "{name}" stays exactly as it is. LifeBuckets won't change, move or delete it. You can keep it, rename it or delete it yourself. | Nothing more is promised |
| 5 | Buttons | **Move into a new tracker** · Not now | Choosing it is the user's explicit authorization, so it joins [page 33](33-consequential-operations.md)'s first table |
| 5a | Under Not now | LifeBuckets keeps using "{name}" for now. Each day's saved copy then keeps the values but not formatting or formulas. We'll ask again at your next Close day. | `kept`: the integration account reads and writes the old tracker, inside {folder}, with values-only copies (05's page 48). No limit and no end date (S013-AC04) |

## From `creating` to `done`

A progress list with ◷, ✓ and ✕, read politely, as on page 28, one line per state: `creating` "Making "{new name}" and placing it in {folder}"; `copying` "Copying everything from "{name}""; `verifying` "Checking the new tracker matches"; `switching` "Switching to "{new name}"". A step shows ✓ only once it's done, so the new tracker is ✓ only when it's in {folder}. At `verifying` the new tracker is read back and must match the old one, as page 28's check does. If it doesn't match, or the old one changed meanwhile, copying runs once more, with no new line. For a D3 member, waiting changes are sent first, and from `copying` to the switch, marks and phase buttons pause behind "Moving your tracker…". At connect, page 28's "Connecting…" pause covers it. The old tracker is read only through the folder's sharing, never outside {folder}.

- **`stopped`:** "The move stopped before it finished. Nothing changed in "{name}", and nothing switched." with **Try again** and Not now. Try again resumes without making a second tracker, because the half-made one is tagged and found first. After a closed tab or lost connection, the next load shows the same. LifeBuckets never deletes what it made.
- **409 `changed_during_copy`:** ""{name}" changed while LifeBuckets was copying it. Nothing switched; try again." with **Try again**. Shown when the old tracker changes a second time (05's page 48).
- **`done`:** "Your tracker is now "{new name}" in {folder}. Formulas and formatting came across. The old one, "{name}", is untouched. Your new tracker has one extra tab at the end, "About this migration". It links to "{name}" and shows the check LifeBuckets made. You can delete it whenever you like." with **Open in Google Sheets ↗** and Continue. For a former D3 tracker, while LifeBuckets' earlier account can still open the old one, done adds: "LifeBuckets' earlier account can still open "{name}". In Google Drive, remove {earlier address} from its sharing." with page 30's steps and Check again (05's page 48; 11's step M5b).
