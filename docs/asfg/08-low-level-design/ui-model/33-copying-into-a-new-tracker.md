# Copying a tracker into a new one

`drive.file` reaches only files LifeBuckets created, so it can't reach a tracker LifeBuckets didn't create. For such a tracker inside the folder, LifeBuckets offers a one-time migration: a new tracker in the folder, with the old one's contents copied in, and the old one left untouched. That covers a tracker found in the folder at connect, and a D3 tracker the member has moved or copied into the folder. [Page 26](26-connecting-in-four-steps.md)'s `finishing` and [page 30](30-moving-off-full-drive.md)'s D3 step both open this flow.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. GUI Specs is drafting the screen in GUI 35 and 36, so the texts here are placeholders.

**Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)):
- **Q9, Option A:** the copy is a one-time migration, not normal registration behaviour. It must:
  - keep the original tracker untouched;
  - preserve "relevant data, formulas, formatting, history and spreadsheet functionality";
  - be validated before the new tracker becomes the authoritative one.
- **Reuse, not duplicates:** a Reconnect reuses the registered tracker. A tracker already reachable through the member's narrow grant is reused where possible. New users without a tracker get the generic starter.
- **Q9b:** no exception for reading files outside the folder. The member moves or copies the tracker into the folder first.

05's [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md) settles `changed_during_copy` and Not now, and 05's [page 49](../../05-high-level-design-and-architecture/49-sprint-013-adopted-tracker-migration.md) (`3c0f006842da`) says how formulas and formatting survive the copy. Everything else is **Proposed** by 08 or **Open**.

```mermaid
stateDiagram-v2
    direction LR
    offer --> creating: Copy into a new tracker
    offer --> kept: Not now
    kept --> offer: the next Close day
    creating --> copying: new tracker made and tagged
    copying --> restoring: every tab copied
    restoring --> verifying: names, order, ranges restored
    verifying --> copying: the old one changed
    verifying --> stopped: no match, new one marked
    verifying --> switching: validated
    switching --> done: membership points to the new tracker
    copying --> stopped: a call fails
    stopped --> creating: Try again, finds its tagged tracker
```

*Figure: The migration. The old tracker is only ever read, and only inside the folder. Until `switching` ends, the member's live tracker stays where it was.*

## The states

| State | What happens |
| --- | --- |
| `offer` | Names the old tracker and says it stays as it is. At connect, each found tracker gets "Copy into a new tracker", beside page 24's "Create a new tracker from this browser's work". Choosing one is the member's explicit authorization. A tracker the member's grant already reaches gets no offer: it is reused |
| `creating` | The member's grant creates "LifeBuckets" in the folder, tagged with the `regId`, its role and the old tracker's ID. A retry finds it by that tag first (US09, S013-AC06) |
| `copying` | Our account copies each tab of the old tracker into the new one with the Sheets API's per-tab copy, in order, through the share (06's C4b). This is its only write to a tracker, and it happens before the switch. If C4b loses a kept item, the fallbacks are an xlsx round-trip (C4c), then a rebuild (C4d); 06's C4 picks. Changes pause behind "Moving…" from here until `switching` ends, and the queue must be empty first, as on page 16 |
| `restoring` | The member's grant renames the tabs and sets their order. It restores named and protected ranges, developer metadata, locale and time zone. Nothing is deleted: the new file's empty default tab is renamed "About this migration" and placed last (05's page 49). It links to the old file and records the validation result, and the user may remove it. If Pablo prefers no extra tab, 05's alternative fills the default tab as the first source tab instead (**Open for Pablo**) |
| `verifying` | Validates the new tracker before switching (Pablo's Q9): both trackers are read and compared tab by tab, skipping "About this migration", and the result is written into that tab. A cross-tab formula the copy broke is rewritten from the source's text (05's page 49). A mismatch keeps the old tracker active, and the new one kept and marked "(not verified)", then `stopped`. If the old one changed, the source fingerprint shows it: copying restarts once, and a second change stops with 409 `changed_during_copy` (05's page 48) |
| `switching` | One transaction records the new tracker on the membership as the authoritative one. A D3 member becomes `linked` |
| `done` | "Your data is in the new tracker in {folder}. {old tracker} hasn't changed.", with Open in Google Sheets ↗ |
| `stopped` | Says what failed, and that nothing changed in the old tracker. Try again after a failed call finds the tagged tracker and resumes; after a mismatch, it starts a new one and never adopts a marked one, as page 18 does for Close copies (Proposed by 08) |
| `kept` | Not now, with no time limit. The old tracker, inside the folder, keeps working on our account's path, read and written there, with values-only Close copies. The offer returns at each Close day (05's page 48) |

## Rules

- **The old tracker is never written,** moved, renamed, trashed or re-shared (05's page 44). It stays where it is, and the member may keep or delete it in Drive. Its version history, comments and bound scripts stay with it, and the new tracker's LifeBuckets tab links to it (05's page 49).
- **Nothing outside the folder is read** (Q9b). A tracker the member copied into the folder is migrated from that copy; the original outside is never read.
- **Local work at connect** follows page 24. Copying a found tracker leaves the browser's work in the browser, inactive (D4).
- **Copies afterwards are native.** The member's grant makes them, and the new tracker's daily reads and writes use the member's own quota (05's page 41).
