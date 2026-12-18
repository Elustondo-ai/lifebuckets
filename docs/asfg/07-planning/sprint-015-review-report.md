# SPRINT-015 review: voice for every control

**For** Pablo. **Written by** 07 Planning, which owns this page, on 17 December 2026, before the sprint closed, and refreshed after Codex's review. **Branch** [`codex/sprint-015-voice-controls`](https://github.com/Elustondo-ai/lifebuckets/tree/codex/sprint-015-voice-controls) at [`3827b20`](https://github.com/Elustondo-ai/lifebuckets/commit/3827b20), the last code commit; later commits change documents only. The plan is [page 56](56-sprint-015-voice-for-every-control.md), with its conditions and live check on [page 56.1](56.1-sprint-015-align-conditions-and-live-check.md).

**Closed unfinished** on 17 December 2026, receipt `9496aaa9`. You chose "Yes, finish it", then "Yes, fix first" after Codex's review, then "yes, close it" with the live check incomplete. The receipt passes AC01 to AC04, with gaps on AC03 and AC04, and leaves AC05 and AC06 unverified.

**Goal, in plain words:** say what you would tap, on every daily screen, and watch it happen.

**What you can do now, on lifebuckets-dev, with any account:** say or type to the "Tell LifeBuckets…" bar to work any button, field or mark on the screen, as a tap would, with **Undo**. Set Feel's measures and note, color a row, mark a bucket done, or press a step. A control that moves the day asks for your **yes** first. The bar shows your chosen privacy line before the first send.

**What's still open:** your live check is unfinished. L1 to L3 on Feel partly passed, and L4 to L10 haven't run. The model picks the right control about 94–95% of the time, below E6's 95% target, and you accepted that for this sprint. You found the bar clumsy and slow, so SPRINT-016 is a real-time conversation.

![Feel's check-in, a mockup: Energy 4 of 10, Mood 6 of 10, Stress and Motivation not set, a note, and Start planning.](../08-low-level-design/gui-specs/v2/images/03-feel.png)

*Feel's check-in, the first screen built for voice. A GUI v2.1 mockup, not a screenshot.*

## Stories

### The catalog (S015-AC01)

08's [voice catalog](../08-low-level-design/voice/README.md) lists about 80 controls, screen by screen: what you can say, the control it works, whether it moves the day, and Undo. You accepted it on 17 December at [`7f96d2e`](https://github.com/Elustondo-ai/lifebuckets/commit/7f96d2e), with six answers (Q1 to Q5, D1).

### One design for every control (S015-AC02)

Each control carries a `data-control` name and a `data-value`. The bar sends only the controls that are shown and enabled, the server checks the AI's pick against that list ([server commands](../../../server/commands.md)), and the page works the control as a tap would ([controls](../../../app/features/daily-cycle/controls.md)). No button has its own code. One [phrase table](../../../app/features/daily-cycle/voice-phrases.md) drives every test. It starts at [`f741061`](https://github.com/Elustondo-ai/lifebuckets/commit/f741061). **Try:** on any daily screen on dev, say a phrase from the catalog. Expect the control to light up, then change.

### Feel's check-in by voice (S015-AC03)

"My energy is low" sets Energy to 3. One sentence can set up to five answers, a note adds to the end, and Start planning waits for your yes. **Try:** on Feel, say "energy 6, mood 5, note: slept badly", then tap Undo. Expect three changes, then all three put back.

### Every control, screen by screen (S015-AC04)

All of catalog pages 01 to 06 are built ([`bb13980`](https://github.com/Elustondo-ai/lifebuckets/commit/bb13980)), and a coverage test fails if any name lacks a phrase or a hook. All 12 controls that move the day ask for a yes. That's 13 names, because Review and close appears twice. Close day's yes names the day. **Try:** on Close, say "close the day". Expect "Say yes to close {day}"; anything but yes cancels.

### SPRINT-014's carry-over (S015-AC05)

"Mark {a row} red" with Undo, and "go to Do", are L4 and L5 of the live check. Neither has run live yet.

## Codex's review: keep the design, fix five defects

- Codex reviewed dev at `5e8789d` and found defects A to E. You chose "Yes, fix first", and each fix began with a test that failed ([`2f8168e`](https://github.com/Elustondo-ai/lifebuckets/commit/2f8168e)). [`6ab2c42`](https://github.com/Elustondo-ai/lifebuckets/commit/6ab2c42): your words are checked, never used to swap the model's answer (A); two rows with one name ask which (E).
- [`e8fe65a`](https://github.com/Elustondo-ai/lifebuckets/commit/e8fe65a): a late reply can't override navigation (B); Undo keeps your own edits and acts only on its own day (C); a value is checked again after the highlight (D); a confirmed save comes first (E). [`3827b20`](https://github.com/Elustondo-ai/lifebuckets/commit/3827b20) then states the square as a mark's default.

## Evidence

| Check | Result |
| --- | --- |
| Tests after the fixes | Server ([test_commands](../../../server/tests/test_commands.md)) 971 passed, 1 skipped. Unit 248 passed. Typecheck clean. Voice ([voice-commands.spec](../../../e2e/daily-cycle/voice-commands.spec.md)) and help ([help.spec](../../../e2e/chatkit/help.spec.md)) 46 of 46. Full browser suite at `e8fe65a`: 151 passed, 2 skipped, and the 7 failures known since before SPRINT-014. |
| Real model, agent runs | C13 runs 15 and 16 on gpt-4.1-mini. Run 16: 94.4% right on their own screens (185 of 196), 93.1% on the tree's list (67 of 72), median about 650 ms. Run 15: 95.4% and 93.1%. No unasked step in either: 20 of 20 and 8 of 8. The C13 test now checks E6, so it fails on accuracy; it runs only on request. Not live evidence. |
| Dev and production | Dev website `3827b20` ([run 50202581996](https://github.com/Elustondo-ai/lifebuckets/actions/runs/50202581996), success). Backend `lifebuckets-chat-00029-pnl` serves 100%, no errors logged. Production untouched: `00003-rx7`, `main` at `d83a585`. |
| Your live check | L1 to L3 on Feel, tested at `5e8789d` (revision 00027-t52), partly passed: "it sort of work… clumsy but sort of work… it will be nice to have real time conversation it feels slow". L4 to L10 haven't run. |

## Criteria

| Criterion | Result |
| --- | --- |
| AC01 the catalog | **Pass**: you accepted it. |
| AC02 one design for every control | **Pass in tests**, live on dev. |
| AC03 Feel | **Tests pass.** Live: partly passed. |
| AC04 every control, yes before moving the day | **Pass in tests.** L9 hasn't run live. |
| AC05 SPRINT-014's carry-over | **Not run live.** |
| AC06 tests, real model, production unchanged | **Tests pass.** Real model: 94.4% and 93.1%, below E6's 95%, accepted by you, with no unasked step. Production is unchanged. The live check is incomplete. |

## Decisions made in this sprint, all on 17 December

- **The catalog is accepted**, with Q1 to Q5 and D1: every control that moves the day asks for a yes; Feel's word scale; voice adds to a note; account actions stay taps; up to five steps on Feel; Undo opening is drawn dark.
- **Agent runs on the real model** with dev's key are allowed, under US$1 a run. **The sprint restarted twice**: for the help browser test (`e2e/chatkit/help.spec.*`), then for `app/data/client.*`, for the fixes.
- **The privacy line** on the bar and the ask sheet is yours ([C10 on page 56.1](56.1-sprint-015-align-conditions-and-live-check.md)). The 30 days move to a link once the privacy policy is published.
- **Accept about 94–95% accuracy with 100% safety** for SPRINT-015, below E6's 95% target ([C11 on page 56.1](56.1-sprint-015-align-conditions-and-live-check.md)). E6 itself is unchanged. Not chosen: a bigger model, at about five times the cost per command.
- **SPRINT-016 is decided:** a real-time voice conversation that keeps the send bar too, both modes.

## Still open

- **Live checks L4 to L10.** **Recurring misses:** "feeling a bit sad" gives Mood 5, "add to my note: …" does nothing, and "go to A to G" and "back to Plan" pick the wrong target. 09's idea for SPRINT-016: when unsure, ask "square or circle?".
- **Three limits:** a jump back over several phases has no Undo; Keep mine and Discard aren't browser-tested; "go to Close" on Do may only look. 08 is recording the built state in the catalog; SPRINT-013's open items and the lean documentation plan carry over.

## What I need from you

- **Try (optional):** the rest of [page 56.1](56.1-sprint-015-align-conditions-and-live-check.md)'s live check on dev, L4 to L10.
- **Decide:** start SPRINT-016, a real-time voice conversation that keeps the send bar too, from a fresh 00 session.
