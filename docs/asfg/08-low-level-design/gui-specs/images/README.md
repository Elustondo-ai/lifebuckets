# Daily-cycle GUI mockups, Sprint 009

These twelve images are the labelled mockups of the Sprint 009 GUI specs. Each shows one screen of LifeBuckets' daily cycle at phone width, with numbered purple callouts that match its page's element table. Every image carries an amber "MOCKUP · GUI SPEC · PROPOSAL" banner: none is a screenshot of the live app.

**Status.** ASFG-08's GUI Specs sub-specialist made them on 8 December 2026. On 10 December the specs were updated for v2.1, and most pages now embed v2.1's mockups from [v2/images](../v2/images/README.md). Pages [04](../04-new-day-older-day-open.md), [10](../10-closed.md) and [13](../13-map-row-layout.md) still embed images from here, with a note on what v2.1 changes. The others are kept as Sprint 009's record.

<a href="03-new-day.png"><img src="03-new-day.png" width="200" alt="MOCKUP of New day: the date, the New day · not open yet chip, an Assistant card, a Before 10:00 card and an Open today button, with purple numbered callouts."></a>

*Figure: One of the twelve, New day, as Sprint 009 drew it. The others follow the same layout and banner.*

## How they were made

- **Sources.** Hand-written static HTML in [src](src/), one file per image, sharing `src/mock.css`. Its colors, sizes and type copy `app/shell/base.css` and `app/features/life-map/map.css` as of 8 December 2026. No application code runs. v2.1's own stylesheet builds on `mock.css`.
- **Rendering.** Playwright driving the installed Chrome at the page's own width, 390 px or, for the map rows, 375 px, at 2× pixels, US English, UTC. Each `src/NN-name.html` becomes `NN-name.png`, 780 or 750 px wide. The short rendering script was kept only in the session's scratch space.
- **Sample content.** Bucket codes, names, Current Focus and Status colors come from the DEV tracker, as in the storyboard. The Assistant's messages on mockup 12 and the counts are invented.
- **Tap areas.** Dashed violet boxes on Plan, Do and the shared states mark 44 px hit areas; the app does not draw them.

To change a mockup, edit its HTML, render it again at the same size, and check the page that embeds it.
