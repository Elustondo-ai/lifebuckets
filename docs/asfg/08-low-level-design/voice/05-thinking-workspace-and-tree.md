# Detailed thinking, a bucket's page, and the tree by voice

Detailed thinking walks the buckets selected for today, one at a time. A bucket's page and the tree are views that open from anywhere and never move the day ([GUI pages 20, 21 and 23](../gui-specs/README.md); `Thinking.tsx`, `Workspace.tsx`, `LifeMap.tsx`). The rows for marks and for "For today" are shared by every screen that shows them.

![Detailed thinking, a mockup: one selected bucket with its marks, the question "What is today's engagement?" and the three For today choices.](../gui-specs/v2/images/09-detailed-thinking.png)

*Figure 1: one step of detailed thinking. This is a GUI v2.1 mockup, not a screenshot; the bar is drawn as it was before SPRINT-014. It draws "Next: A21 Fasting" dark, but that button is an outlined step that doesn't move the day (GUI page 01).*

## Shared rows: thinking, a bucket's page and Close

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "Mind is done for today", "not today for Health", "Body is still to do" | `today:{itemId}` is a choice: done, still or not-today. Done writes blue. Not today writes white with its outcome. Still to do puts back the earlier color, or yellow. | no | The earlier choice and color |
| "for Mind: a 20-minute walk", "write about Health: call the doctor", "replace Mind's reflection with…" | `reflection:{itemId}` adds the words to the end of the bucket's reflection (Q3, decided by Pablo on 17 December), and "replace … with" replaces it. A reflection holds at most 1,000 characters. Your words go in as heard and are never rewritten ([page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), C7). It is saved through the queue, and no color changes. | no | The earlier text |

## Detailed thinking (`thinking`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "go to Fasting", "take me to A21" | `thinking.item:{itemId}` works a row of the list and goes to that bucket's step | no | The list |
| "open Things", "collapse Life" | `thinking.group:{categoryId}` opens or closes a category in the list | no | The group as it was |
| "start", "let's go through them" | `thinking.start` works "Start: {first bucket}" | no | The list |
| "next", "previous" | `thinking.next` and `thinking.back` work "Next: {bucket}", and "‹ Previous" or "‹ The list". At the first step, back is "‹ A–G planning". | no | The step you were on |
| "skip", "skip the rest" | `thinking.skip` works "Skip", going to the list's end | no | The step you were on |
| "start Do", "I'm ready to do" | `thinking.start-do` works the dark "Start Do", at the list's end or the last step: `next`, landing on Do. It asks first and is disabled offline. | **yes**, asks first | The day back in Plan, at the list's end (asks first) |

## A bucket's page (`workspace`) and the tree (`tree`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "mark Mind green", "Mind's condition is blue" | `square:{itemId}` or `circle:{itemId}`. Read-only during Opening, with no day open, and in the tree outside Plan. | no | The earlier color |
| "keep mine", "send it again" | `workspace.keep-mine` works "Keep mine" after the tracker refused a reflection, and queues it again. Not browser-tested yet ([page 07](07-differences-and-questions.md)). | no | none |
| "discard it" | `workspace.discard` works "Discard" and asks first, as its own dialog does today ("Discard this text?"), through the registry's `asks` flag, since it doesn't move the day. Not browser-tested yet. | no | none: the text is gone |
| "open Swimming", "show the sub-bucket Swimming" | `name:{itemId}` works a child's or a row's name, opening that page | no | The page you were on |
| "open Things", "collapse Life" | `tree.category:{categoryId}` opens or closes a category in the tree | no | The tree as it was |
| "show Body's sub-buckets", "hide them" | `tree.children:{itemId}` works "▸ {n}" or "▾" | no | The tree as it was |
| "return", "back to Plan" | `frame.return` works "‹ Return to {origin}", as on [page 01](01-every-screen.md) | no | The view |
