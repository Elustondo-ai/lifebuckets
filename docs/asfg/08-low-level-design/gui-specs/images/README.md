# Daily-cycle GUI mockups

These twelve images are the labelled mockups embedded in the [GUI specs](../README.md). Each shows one screen of LifeBuckets' daily cycle at phone width, with numbered purple callouts that match the element table of its page. Every image carries an amber "MOCKUP · GUI SPEC · PROPOSAL" banner: none is a screenshot of the live app.

**Status.** ASFG-08's GUI Specs sub-specialist made them on 8 December 2026. Nobody has reviewed them.

<a href="03-new-day.png"><img src="03-new-day.png" width="200" alt="MOCKUP of New day: the date, the New day · not open yet chip, an Assistant card, a Before 10:00 card and an Open today button, with purple numbered callouts."></a>

*Figure: One of the twelve, New day. The others follow the same layout and banner. The Assistant bar, deferred, appears only on its own mockup, 12.*

## How they were made

- **Sources.** Hand-written static HTML in [src](src/), one file per image, sharing `src/mock.css`. Its colors, sizes and type copy `app/shell/base.css` and `app/features/life-map/map.css` as of 8 December 2026. No application code runs.
- **Rendering.** Playwright driving the installed Chrome at the page's own width, 390 px or, for the map rows, 375 px, at 2× pixels, full-page capture, US English, UTC. Each `src/NN-name.html` becomes `NN-name.png`, 780 or 750 px wide. The short rendering script was kept only in the session's scratch space.
- **Sample content.** Bucket codes, names, Current Focus and Status colors come from the DEV tracker, as in the storyboard. The Assistant's messages on mockup 12 and the counts are invented.
- **Tap areas.** Dashed violet boxes on Plan, Do and the shared states mark 44 px hit areas; the app does not draw them.

To change a mockup, edit its HTML, render it again at the same size, and check the page that embeds it.
