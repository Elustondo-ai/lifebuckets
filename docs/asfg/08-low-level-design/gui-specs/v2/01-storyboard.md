# The v2.1 storyboard: the day, its groups and its steps

The guided day keeps its shape. The user opens the day and notices what matters. They check in, then look at the whole life and choose where to put attention. Next they think through the selected buckets, do the work, and close the day. Any screen can also be opened directly, from the menu or from a bucket's name, without moving the day.

**Status.** v2.1 proposal for Pablo's review, 9 December 2026. Not built.

<a href="images/00-storyboard.png"><img src="images/00-storyboard.png" width="640" alt="MOCKUP. The master storyboard with five zones: New day, Opening, Plan, Do, Close, and a column of views reachable from any screen."></a>

*Figure: MOCKUP. Dark arrows are phase events, which move the stored day. Grey arrows are steps, which change only the screen. The blue dashed line opens a bucket's page as a view.*

## Groups, steps and the stored phase

| Visible group | Steps, in order | Stored phase |
| --- | --- | --- |
| New day | 01 Before opening | `new-day` |
| Opening | 02 Awareness: "what should I know about today?", with its drill-down 02B; then 03 Feel: "how am I arriving today?" | `feel` |
| Plan | 04 Whole-life overview, 05 Daily planning A to G, 09 Detailed thinking | `plan` |
| Do | 10 Do | `do` |
| Close | Close, as Sprint 009 built it | `close` |

- **Proposed:** the steps bar reads Opening, Plan, Do, Close. A line under it names the group's steps, such as "Awareness: what to know today · Feel: how I arrive". Awareness and Feel are separate screens with separate questions.
- **Why the stored value stays `feel`:** the [UI model](../../ui-model/11-v2.1-phase-events-and-navigation.md) keeps its five phases and six events, and steps live in the URL. The label "Opening" is what the user sees; the stored value only says which phase the day is in. Making Awareness a phase of its own would add a stored phase and change the model, for no gain on screen.
- **One set of example data** runs through every screen and journey. There are 6 red areas: A1 Mind, A31 Lelia, 3 in B-Things and 1 in C-Work. Twelve buckets are planned. A2 Body is not planned, but two of its children are; A3 We and its child A34 Family both are.

## Reading the storyboard

- **Guided entry** follows the arrows. Each phase change has its own labelled button: Open today, Start planning, Start Do, Go to Close and Close day ([page 08](08-navigation.md)).
- **Direct entry** opens a view: the bucket page, a bucket with children, the menu or the tree. A view has no phase buttons, only Return, which goes back to the same screen and scroll.
- **Every screen shares** the menu, the sync chip and the assistant's round microphone in the action bar ([page 05](05-do-close-shared.md)).
- **The color key**, which was a small legend in v2, now sits on the overview, A to G and the tree. The [definitions](07-definitions.md) explain it in full.

**Open:** none for the structure. Whether a user may do phases at different times stays as Sprint 009 built it: a day opens only by tap and stays open until closed.
