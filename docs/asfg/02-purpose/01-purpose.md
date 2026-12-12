# Why LifeBuckets exists

LifeBuckets helps one person look after their whole life.
It puts every area of that life on one screen, so the User can see which areas need attention, which are being maintained and which need nothing right now.

![Concept illustration in three panels joined by arrows. Left, "The User today": life areas spread across Drive folders, a Sheets tracker and Reminders, kept consistent by hand. Middle, "One life map": a phone showing seven category rows from A Life to G Fun, each with small circles for condition above squares for action, one category expanded into individual luckets, an open day in the header and a note that it works offline after loading. Right, "What gets better": see the whole life at a glance, tell condition from the day's action, review at your own pace, and count maintenance or rest as success. A dashed box at the bottom asks whether an AI Assistant belongs in this purpose.](images/lifebuckets-purpose.svg)

*The intended vision, not a record of what the application does today. The colors are illustrative: their meanings are not yet agreed. The dashed box is an open Purpose decision. What is built today is shown, with screenshots, in [What LifeBuckets is](../01-context-and-domain-analysis/01-what-lifebuckets-is.md).*

**Status.** Draft. ASFG-02 (Purpose) migrated it on 30 November 2026 from the September 2026 first-screen intent (`docs/02-intent/intent.md`) and the old context (`docs/01-context-and-domain-analysis/context.md`), both read at commit `5737a9b`. Neither source was marked approved, and no one has accepted this draft. One open decision, about the Assistant, keeps it from being ready for acceptance.

## Whose problem, and what problem

The User is one person managing their own life on a phone and a desktop computer.
They already organize that life by hand in Google Drive folders, a Google Sheets tracker and Apple Reminders, and they keep those three consistent themselves.
What is missing is one place to see the whole picture: every life area together, its actual condition, and what is being done about it on the day being reviewed.
Context describes this setting in more detail in [how the owner works today](../01-context-and-domain-analysis/13-how-the-owner-works-today.md).

## Why it should exist

LifeBuckets should make ordinary personal review easier and more pleasant.
The old context names three rhythms it should support: broad life reviews; a daily cycle of observing, thinking, acting and reviewing; and plain working days spent doing tasks.
It must not impose a daily completion ritual. The User reviews at their own pace.
It joins the tools the User already keeps rather than replacing them. In Pablo's words of 12 December, LifeBuckets "is a participant in an existing personal information ecosystem, not the exclusive owner of that ecosystem" ([page 11](11-sprint-012-purpose.md)).

## What success means

Success means the map is useful during ordinary personal review. It does not mean making every indicator green.
Maintaining an area, deliberately leaving it alone and having nothing to do are all valid outcomes.
The map should also be truthful: it shows each area's own condition and action, without an average or ranking that could hide them.

## Read next

- [Outcomes and boundaries](02-outcomes-and-boundaries.md): what should get better, and what is in and out.
- [Acceptance questions](03-acceptance-questions.md): how the User can tell, and which decisions are still open.
- [The old intent versus the code](04-old-intent-versus-code.md): where the September intent and today's application disagree.
- [Migration record](05-migration-sources-and-handoffs.md): sources used, material skipped and handoffs to other stages.
