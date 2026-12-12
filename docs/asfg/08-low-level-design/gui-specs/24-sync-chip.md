# The sync chip: changes kept on the device, saved in batches

A tap now changes a mark at once. The phone keeps the change and sends its changes to the tracker in batches, so planning twenty squares no longer hits LifeBuckets' own limit of 30 requests a minute. Reflections travel the same way. The sync chip at the top of every screen always says where the changes are. Tapped, it lists them and offers Sync now. Phase events don't queue: they still wait for the tracker.

**Status.** New on 10 December 2026 for v2.1. **Confirmed by Pablo** that day, under choice 3 ([v2 page 06](v2/06-decisions.md)): marks queue on trusted devices, offline too, phase events stay online, and the chip is a requirement. He wanted it for the subway, where the connection drops and comes back while he keeps planning. He asked for "a small indicator on the screen top" showing there is local data not yet on the server. The model is [UI model page 13](../ui-model/13-v2.1-saving-at-once.md). 05 proposes the numbers ([page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md)) and the batch route, `POST /api/tracker/changes`. The wording is GUI Specs'; if Pablo wants a different look, 00 passes it on. Updated on 12 December 2026 for Pablo's Drive architecture of that day: 403 `grant_ended` pauses the queue, and the panel offers Reconnect Google ([page 32](32-account-menu-and-drive-approval.md)).

<a href="v2/images/13-sync-states.png"><img src="v2/images/13-sync-states.png" width="640" alt="MOCKUP. The chip's labels: Saved, 3 waiting, Syncing 3…, Offline · 3, 3 · retry in 42 s and Paused · 3, each with its meaning; the panel when the chip is tapped, with the waiting changes and Sync now; what stopped PME; 05's timing and retries; and Pablo's decision of 10 December."></a>

*Figure: MOCKUP, not the live app, rendered in Chrome on 10 December 2026.*

## The chip

It sits in the header of every screen, views included, between the title and the avatar. It is always shown. Whenever the device holds changes the tracker doesn't have yet, it shows their count, {n}.

| State, from UI model page 13 | Exact text | Dot | Accessible name |
| --- | --- | --- | --- |
| Saved | Saved | Green | "Sync: everything is saved. Show details" |
| Waiting | {n} waiting | Amber | "Sync: 3 changes waiting. Show details" |
| Waiting, with a retry due | {n} · retry in {s} s, counting down | Amber | "Sync: 3 changes waiting, retrying in 42 seconds. Show details" |
| Syncing | Syncing {n}… | Amber | "Sync: saving 3 changes. Show details" |
| Offline | Offline · {n}; with nothing waiting, Offline | Grey | "Sync: offline, 3 changes kept on this device. Show details" |
| Paused | Paused · {n} | Red | "Sync is paused, 3 changes kept on this device. Show details" |
| Some not applied | {k} not saved, until the panel is opened | Red | "Sync: 1 change not saved. Show details" |

The chip is a button: a 12 px pill with a 44 px hit area. A polite live region reads a change of state, at most once every 10 s. **Each unsaved mark** shows a 10 px near-black dot ringed white at its top right until its change is saved, and an unsaved reflection says "Waiting to save" under its field ([page 02](02-shared-layout-and-states.md), [page 20](20-bucket-workspace.md)).

## The panel, when the chip is tapped

| # | Element | Exact text | Notes |
| --- | --- | --- | --- |
| 1 | Waiting list | {n} changes waiting: A0 Awareness today, A1 Mind today, A1 Mind reflection. Last saved 09:56. | "today" is a Day cell, "status" a Status cell, "reflection" a reflection. When saved: "Everything is in your tracker. Last saved 09:56." |
| 2 | Sync now, a 44 px button | Sync now | Sends at once. During the 60 s wait after "too many requests" it waits, and the chip keeps counting down. After Paused, it starts again |
| 3 | Not applied | {k} change didn't apply: A1 Mind today. Your tracker had changed, so its color is shown and the row says "Not saved". | Opening the panel clears the chip's "not saved" state |
| 4 | Paused reason | Sync is paused. Your changes are kept on this device. | Then the server's message for a 400 or 422, a "Sign in again" button after a 401, or "Google Drive needs your approval again." with **Reconnect Google** after a 403 `grant_ended` |

The panel is a popover under the chip, a dialog named "Sync"; Esc or a tap outside closes it.

## When batches go, proposed by 05

A batch goes 2 s after the last change, and no later than 5 s after the oldest. It carries at most 25 changes or 16 KB, as one request, with one batch in flight and at least 4 s between starts. It goes at once on Sync now, coming back online, opening or leaving the app, asking the assistant, and Close day. Failures retry after 5, 10, 20, 40 and 80 s, then pause. After a 429 from our own limit, it waits 60 s, and pauses after three in a row. A change whose cell moved elsewhere, or whose day closed, is refused: the tracker wins, and nothing merges.

## Devices and signing out

- **Trusted device:** the queue is kept with the tracker copy, so a closed tab or a restart loses nothing. Offline, marks and reflections still work and queue; dark buttons are disabled (Pablo, 10 December).
- **Untrusted device:** the queue stays in memory while online, and the browser warns before the tab closes while changes wait. It makes no changes offline and shows today's message.
- **Signing out** sends the queue first. If that can't finish, it asks: "3 changes haven't reached your tracker. Sign out and lose them?", with "Stay signed in" first and "Sign out and lose them" second.
- **Close day** sends the queue and waits for it ([page 09](09-close.md)). No other phase event waits.
