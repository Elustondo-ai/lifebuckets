# Intended: the tracker design Pablo chose

What we intend to build, from architecture's side, is the tracker design on page 17. Each signed-in Google user links a tracker spreadsheet they own. The LifeBuckets server reads and writes it with its own Google identity, so nobody sees a Google permission prompt.

The safety idea is simple. Once a sheet is linked, the browser never names a sheet again: the server finds it from the verified sign-in. When a user links a sheet, the server asks Drive who owns it, and refuses unless the owner's email matches the user's.

Pablo made the key choices himself on 1 December. Each user links their own tracker. The links live in their own Firestore database, at a small billed cost, so the server's identity never gets access to anyone's life-map data. The open day lives in the user's LifeBuckets tab, which the server may create: the only structural change it makes. Close day clears the Day column.

Two honest limits. Pablo chose those parts, but nobody has formally approved page 17 as a whole: he deferred approval receipts, and the folder still says "proposed". And pages 10 to 16, the Google Drive access design, are superseded; they stay as the record of the sprint he closed unfinished.

## Fine print

- Design: [page 17](../../../../17-sprint-006-tracker-sheet-design.md), committed at `fa6c20e` and unchanged at the snapshot (SHA-256 starts `57fae951b67b`). Its verdict: confirmed, with three conditions.
- Pablo's choices, relayed by the Team 001 lead on 1 December 2026 (UTC): access by sharing with the server's identity; read and write; each user's own tracker, self-serve; the separate links database, approved at a small billed cost; the open day in the LifeBuckets tab; the server creates that tab; Close day clears column F.
- Approval status: the [folder README](../../../../README.md) says "No human has reviewed or accepted this folder". `.asfg/document-reviews.json` holds no human approval for this folder. The receipts were deferred by Pablo, as relayed earlier in this work.
- Superseded: pages 10 to 16 and the decision record [Google Drive access for the server](../../../../decisions/Google%20Drive%20access%20for%20the%20server/README.md).
- Snapshot: `7a92fb4` on `codex/sprint-006-screen-fixes`, 2 December 2026.
