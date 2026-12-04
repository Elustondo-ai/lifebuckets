# SPRINT-006 alignment review: who does what with Google Drive

This is 03 Use Cases' first-pass review of SPRINT-006, which lets the LifeBuckets owner connect Google Drive and have the server read only the files they approve. It supplies the missing use case (blocker B2) and checks that every commitment shows up as something the owner can see.
**Baseline.** Branch `codex/sprint-006-google-drive-access` at `0ec542d`. `.asfg/sprint.json` SHA-256 `2953d11bbf9b…`. Brief pages [13](../07-planning/13-sprint-006-alignment-brief.md) (`79b44123e47b`) and [14](../07-planning/14-sprint-006-alignment-questions.md) (`8e80deec4e4e`). Written on 30 November 2026, before reading any other stage's Sprint 006 review. Proposed by ASFG-03; not reviewed by a human.

```mermaid
flowchart LR
    sc8["SC-08 Connect<br/>and read"] --> c1["CONNECT,<br/>MINIMUM-SCOPE"]
    sc8 --> c2["APPROVED-ONLY"]
    sc8 --> c3["OWNER-ONLY,<br/>READ-ONLY"]
    sc9["SC-09 Stop<br/>access"] --> c4["DISCONNECT,<br/>REVOKE"]
    sc8 & sc9 --> c5["HOSTED:<br/>the owner's walk-through"]
    none["No owner-visible step:<br/>SECRETS, REGRESSION,<br/>RELEASE-BRANCH, COMPANIONS"]
    classDef muted fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class none muted
```

*Figure: Which scenario shows each commitment ID. The gray box lists the IDs that have no owner-visible behavior and so no scenario.*

## Commitments covered

| ID | Where the owner observes it | Gap found |
| --- | --- | --- |
| S006-CONNECT, S006-MINIMUM-SCOPE | [SC-08](14-scenario-connect-google-drive.md) steps 1 and 2 | Google's consent wording may sound broader than reading (finding 5) |
| S006-APPROVED-ONLY | SC-08 steps 4 to 6 | The refused read had no path the owner could take (finding 1) |
| S006-OWNER-ONLY, S006-READ-ONLY | SC-08 alternatives and outcome | None. Both of Planning's exclusions hold: no Drive writes, and no Assistant use of Drive. |
| S006-DISCONNECT, S006-REVOKE | [SC-09](15-scenario-disconnect-or-revoke-drive.md) flows A and B | What happens to approvals; stale results (findings 3 and 4) |
| S006-HOSTED | SC-08 steps 1 to 6, then SC-09 flow A | None: this sequence is the AC10 walk-through |

**Sources.** The sprint record; 07 pages 08 to 12 and [04-product-backlog](../07-planning/04-product-backlog.md), whose hashes match the brief; 01's [how the owner works today](../01-context-and-domain-analysis/13-how-the-owner-works-today.md) (`e3237339e5f7`); this folder's `02-use-cases.md` (`147f34c1e517`) and `12-open-questions-and-handoffs.md` (`958bf2acde0d`) at `0ec542d`; and `app/routes/home.tsx` plus the Assistant code for the existing link and owner messages. 02's files were mid-edit, so Pablo's D2 words in the brief were used instead.

## Findings

1. **Missing, now supplied.** No use case existed. UC-10, [SC-08](14-scenario-connect-google-drive.md) and [SC-09](15-scenario-disconnect-or-revoke-drive.md) now describe connect, approve, read, refused read, disconnect and revocation at Google, with what the owner sees at each step.
2. **Contradiction.** AC10 requires the owner to "see another refused", but the planned page ("connect, approve, see status and disconnect") gives no way to ask for a file that is not approved. SC-08 step 6 adds "Read a file by link". It needs no new path.
3. **Ambiguous: what can be approved, and what a read shows.** "Resource" could mean a file or a folder, and AC03 says "content or metadata". SC-08 defaults to individual files, with a read showing name, type and modification time.
4. **Ambiguous: what disconnecting and revoking leave behind.** AC05 and AC06 do not say whether approvals survive, and "no stale content" is only certain if Drive results are never saved on the device. SC-09 clears approvals, and SC-08 saves nothing.
5. **Possible conflict, for 05 to confirm against Google's documentation.** Approving through Google's file picker would put an access token in the browser, which AC07 forbids as worded. Approving by link would need a broader read scope, which runs against S006-MINIMUM-SCOPE.

## Required amendments

- **A1, 03, done here:** UC-10 in the [model](01-system-model.md) and [catalogue](02-use-cases.md), plus SC-08 and SC-09.
- **A2, 04:** write findings 2 and 4 into AC03, AC05, AC06 and AC10: the refused read by link, approvals cleared, nothing from Drive saved, and an honest message if Google does not confirm revocation.
- **A3, 05 with 04:** choose the approval interaction and scope so that AC02, AC03 and AC07 hold together, or reword AC07 deliberately.
- **A4, 07:** quote the SC-08 and SC-09 outcomes word for word in the story, and add read-by-link to the browser row's purpose.

## Could a smaller scope meet every commitment?

From the use case: slightly. Every owner step fits in one Drive panel. If that panel opens from the map's account menu instead of its own page, `app/routes/drive.tsx`, `app/routes/drive.md`, `app/routes.ts` and `app/routes.md` could go; 05 and 08 must confirm. Files only and facts-not-contents keep `server/drive/` small. No other path is driven by a use case: the rest serve secrets, regression, hosted release and companions. Pablo decides.

## Downstream effects

04 builds the hosted protocol from SC-08 and then SC-09 flow A. 05 must store approvals so they can be cleared. 06 may want a spike to prove the approval interaction with the real OAuth client. 08 specifies the page states: not connected, connected, read result, refused, reconnect needed, offline and restricted. 09's `e2e/drive/` tests follow the two scenarios.
## Correction round after Pablo's decisions of 30 November 2026

Pablo chose Google's Picker with the `drive.file` scope, a stored connection and the full 36 paths, and he kept the three defaults. SC-08 and SC-09 now follow those decisions. The owner picks files in the Picker. The connection and the picked files last across visits. The refusal of a read by link stays. Disconnecting, removal at Google and Google ending the connection all clear the picked files. Read for this round: 02's review, 04's pages 10 to 12, and 05's pages 10 to 14, which 05 is still revising.
- **Settled:** findings 3 and 5. Pablo decided the approval scope and the read contents, and AC07 is to be reworded to allow a short-lived browser token for the Picker. That still has to be proven.
- **New, 05's F6:** on a device that is not trusted, a full-page trip to Google signs the owner out of LifeBuckets. 05 now connects in a popup, so the owner stays signed in. SC-08 describes the fallback when the popup is blocked.
- **New:** while the Google project is in testing, a stored connection ends after seven days (from 05's Google facts). "Connect once" therefore needs the project published for personal use. This is part of B5, for Pablo.
- **Required, and since done by 04 and 05:**
  - 04: keep the owner seeing a refusal in AC10, now that the owner has a way to trigger one, and clear the picked files on every lost connection (AC05, AC06).
  - 05: show no document text in a read, return from Google to the Drive page rather than `/?drive=connected`, and move the design to the Picker and a stored token.

- **Settled:** Pablo chose the stored-token design, and the sign-in option is recorded as not chosen. 02's consent sentence is in SC-08 step 1. 04's AC03, AC05, AC06 and AC10 and 05's revised pages 11, 12 and 15 now carry every item above.

**For Pablo:** the three defaults are confirmed. One new item at B5: publish the Google project for personal use, or accept reconnecting every week.

**Final verdict: ALIGNED**
