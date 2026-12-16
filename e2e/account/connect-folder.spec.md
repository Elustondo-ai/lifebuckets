# Connect a shared folder, in the browser

[Source: connect-folder.spec.ts](connect-folder.spec.ts) walks SPRINT-013's Connect on a phone-sized screen, with the simulated Google (S013-AC01, AC02, AC06). Google's own pages are a local stand-in, so real Google is checked by hand on dev.

| Test | Shows |
| --- | --- |
| Share, paste the link, approve | An unshared folder, then a viewer share, each say what to fix before Google opens. After approval the tracker and History are in the folder, today's open day moved with them, the success message shows, and a reload opens the tracker |
| A blocked pop-up | The approval runs in this window, the pasted link survives, and no code stays in the address |
| Someone else's folder | Refused after approval with nothing made; the right folder then connects without approving again |
