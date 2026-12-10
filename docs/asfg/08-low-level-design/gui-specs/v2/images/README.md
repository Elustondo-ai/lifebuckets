# GUI v2.1 mockups

These are the mockups for the [v2.1 proposal](../README.md). There are 27 phone screens at 390 × 844 px, and 15 sheets: the storyboard, comparisons, definitions, navigation, assistant, sync, Close, the four journeys and the seven questions. Every phone screen carries an amber "MOCKUP · v2.1" strip; none is a screenshot of the live app.

**Status.** ASFG-08 made them on 9 December 2026 for Pablo's review, revising v2 after Codex's review. Not reviewed.

<a href="00-storyboard.png"><img src="00-storyboard.png" width="480" alt="MOCKUP. The v2.1 master storyboard with thirteen phone screens, phase-event arrows and the color key."></a>

*Figure: The master storyboard, composed from the phone mockups.*

## What is here

- **Phones, by step:** 01 Before opening; 02A Awareness, 02B its drill-down, 02C set aside; 03 Feel; 04A and 04B the overview before and after, 04C larger marks; 05 A to G on the color rule, 05X PME's Concern and Act for comparison; 06 the tree.
- **More phones:** 07 Mind, 07W We and 07F Family as views; 08 Body with children, 08T opened during thinking; 09A the order, 09 Mind's step, 09B a child's step; 10 Do; 11 the menu; 12A to 12D the assistant and dictation; 13B and 13C offline and syncing.
- **Sheets:** 00 storyboard; 02 Awareness directions; 04 overview; 12 assistant; 13 sync; 14 definitions; 15 Concern and Act; 16 reflection examples; 17 navigation; 19 Close; 20 to 23 the journeys; 24 the seven questions.

## How they were made

- **Sources.** Static HTML in [src](src/), one file per image. `src/v2.css` adds the v2 and v2.1 parts to the Sprint 009 mockups' `../../images/src/mock.css`, whose colors and sizes copy the app's `base.css` and `map.css`. Sheets embed the rendered phone images.
- **Rendering.** Playwright drives the installed Chrome with the GPU off, at 2× pixels, US English, UTC. Each page is measured, then captured in a viewport of exactly that size; full-page stitching repeated tiles on the large sheets. Each `src/NAME.html` becomes `NAME.png`; phones first, then sheets. The generator and render scripts were kept only in the session's scratch space, so edit the HTML directly.
- **The review deck.** `../build/LifeBuckets-v2.1-storyboard-review.pptx` is built with python-pptx from [review-deck.md](../review-deck.md). The build folder is kept out of Git.
- **Sample content.** Category and bucket names, sub-buckets and status colors follow the DEV tracker as PME's screenshots show it. One set of example data runs through every screen. Commitments, words, situations, counts and times are invented.
