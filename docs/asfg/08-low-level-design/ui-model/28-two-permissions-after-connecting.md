# Two permissions after connecting

A connected member's LifeBuckets works through two permissions that fail separately:
- the folder's sharing with the integration account;
- the member's file permission, `drive.file`.

This page names the conditions, which routes refuse what, what still works, and the way back from each. GUI 36 holds the bands' wording, and 05's [page 43](../../05-high-level-design-and-architecture/43-sprint-013-credential-lifecycle.md) designs the detection.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. It follows GUI 36, 05's pages 41, 43 and 44, 03's US12 to US14, and 04's S013-AC12. All of it is **Proposed** by 08 or **Open**: Pablo's 13 December decisions on page 46 don't cover it. Updated the same day for 05's revised page 41: the member's grant now reads and writes the tracker LifeBuckets created, so an ended grant stops the tracker too. For members connected in four steps, it replaces [page 23](23-drive-access-events.md)'s single "Drive needs approval".

```mermaid
stateDiagram-v2
    direction LR
    state "Both work" as ok
    state "Sharing missing" as noshare
    state "File permission ended" as nofiles
    state "Both missing" as none
    ok --> noshare: share removed or below Editor
    ok --> nofiles: grant revoked or expired
    noshare --> none: grant ends too
    nofiles --> none: share removed too
    noshare --> ok: shared again, Check again
    nofiles --> ok: Reconnect Google, step 4 only
    none --> noshare: Reconnect Google
    none --> nofiles: shared again
```

*Figure: The access conditions of a `linked` member. Each permission has its own way back. With both missing, the member restores one, then the other.*

## Conditions, and what still works

| Condition | Server answers | Marks, reflections, phase events | Close day; uploads | Way back |
| --- | --- | --- | --- | --- |
| Both work | As today | Saved to the tracker through the member's grant, after the boundary walk as our account (05's page 41) | Copies and uploads go through the grant | – |
| Sharing missing | 409 `folder_unshared` on every tracker route, reads included, because the walk runs first as our account | A trusted device shows its saved copy, steps and views. Marks and reflections queue, and the chip reads "Paused · {n}". Phase events are disabled | Close day disabled; uploads wait | **Share again** opens step 2 for the recorded folder. **Check again** reruns step 3's checks on it, with no paste |
| File permission ended | 403 `grant_ended`, `reason` `ended`, on every tracker route and every create | As for sharing missing | Close day disabled, with "Allow file creation again to close the day." The day stays open, and uploads wait (US13) | **Reconnect Google** opens step 4 only. The server then rechecks the recorded folder silently |
| Both missing | `folder_unshared`, its body saying the grant ended too | As for sharing missing | As for sharing missing | GUI 36's checklist, each line ticked when fixed |

An untrusted device shows only the band and its way back, as page 23 says. A disconnected member is covered on [page 29](29-disconnect-and-sharing.md): `grant_ended` with `reason` `disconnected` refuses every tracker route. LifeBuckets stops using the folder, even while its sharing stays.

## Rules

- **Never one for the other** (US12, S013-AC05). The router never retries a refused call with the other identity.
  - With sharing gone, the walk fails first, and LifeBuckets doesn't reach the tracker through the grant, even though the grant could.
  - With the grant gone, our account never reads or writes the tracker instead, and it creates nothing, since it has no storage of its own.
- **When a loss is noticed.** Both show at the next open or save: a removed share at the boundary walk, and an ended grant at the call made with it (05's page 41).
- **An adopted tracker kept on our account,** after Not now at [page 33](33-copying-into-a-new-tracker.md)'s offer, is read and written by our account. For that member, an ended grant stops only creates.
- **The answer gives both.** Each Drive refusal, and `GET /api/drive/access` (05's page 48; at most one call every 10 seconds per member), carry `access: {sharing, files}`. `sharing` is `ok` or `missing`; `files` is `ok`, `ended` or `disconnected`. The band follows `access`, never a guess.
- **Reconnect asks only for what's missing** (US14, AC12). The binding, tracker and History stay recorded, so nothing is picked again and no second tracker is made. The queue is sent once both work.
- **A close cut short.** If either permission ends during Close day, [page 18](18-close-recovery.md)'s record keeps its state and the day stays open. The close resumes once both work.
- **Nothing broader.** No condition offers full Drive, or falls back to it (AC07).
