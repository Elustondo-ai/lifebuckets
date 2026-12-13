# SPRINT-013: restatements of the purpose for Pablo

This page gives the restatements that follow from [page 12](12-sprint-013-purpose-check.md)'s check of the purpose against Pablo's five commitments, each with recommended wording. 07 sends Pablo's questions through 00, one at a time.
Planning only. Nothing here changes pages 01 to 11 until Pablo approves, and the full-drive flow on dev stays the working baseline until the experiments pass.

```mermaid
flowchart TB
    q1["1. D2 restated: a shared folder<br/>plus per-file permission"] --> q2["2. Pablo's philosophy<br/>on page 01"]
    q2 --> q3["3. Personal context later,<br/>and D1's open part (can wait)"]
    q1 --> d["Then Purpose records what follows<br/>from Pablo's own words, on pages 02, 03 and 11"]
    classDef ask fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef wait fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:6 4,color:#1f2937
    classDef rec fill:#dcfce7,stroke:#15803d,color:#1f2937
    class q1,q2 ask
    class q3 wait
    class d rec
```

*Figure: Questions 1 and 2 belong to SPRINT-013's planning; question 3 can wait for a later sprint. The recorded items need no new question.*

## For Pablo, in this order

1. **D2, restated for the hybrid model.** Recommended wording: "LifeBuckets works only in a root folder in the User's own My Drive. The User shares that folder with the LifeBuckets integration account and gives Google's per-file permission for the files LifeBuckets creates there, so both limits can be checked in Google. LifeBuckets never asks for the whole Drive by default and never falls back to it silently, and its backend still holds every call to that folder."
   - *Options:* A (recommended) adopt it and retire full Drive access once the experiments pass; B adopt it, keeping full Drive as a separate option the User consents to explicitly.
   - *Why A:* B brings back the consent to the whole Drive that the PDF's first heading, "Share a folder, not your entire Drive", rejects. It matches 05's decision (c) and ADR-14 on [page 40](../05-high-level-design-and-architecture/40-sprint-013-proposed-adrs.md) (`7f9d403679e3`, untracked), so 07 can ask both together.
2. **Pablo's philosophy in the purpose.** Recommended: add to page 01's "Why it should exist", after the participant line: "Your life. Your information. Your control. The User's durable information stays in their own Drive, readable and usable without LifeBuckets, and LifeBuckets earns trust through limits the User can check in Google, not through promises alone."
   - *Options:* A (recommended) adopt it; B keep it as a product commitment outside the purpose.
   - *Why A:* it says what the participant line of 12 December already says, and gives commitments 1 to 3 a home in the purpose.
3. **Personal context, and D1's open part. Can wait until after SPRINT-013.** Recommended wording: "Later, not in SPRINT-013: the Assistant may give more personal help from durable context the User can read, correct and remove in their own folder. The User's own words stay apart from AI summaries and inferences, and an inference never becomes a fact about the User by itself."
   - *Options:* A (recommended) record it as a later direction with these conditions, answer C on [page 03](03-acceptance-questions.md)'s D1 diagram; B leave D1's wider role open.
   - *Why A:* in Purpose's view, A says what the Assistant is for beyond read-only help, so its actions and cards could stay open without blocking acceptance. The AI-automation non-goal and "Nothing by inference" still hold.

## Recorded once Pablo approves the direction, with no new question

These follow from Pablo's assignment and PDF, so Purpose records them on pages 02, 03 and 11 without asking again:
- **Disconnect and Close account** stop LifeBuckets using both permissions. LifeBuckets revokes its own OAuth grant. The folder share is removed with the User's confirmation, or the User is shown exactly how to remove it. Files stay in the User's Drive (assignment §8, G).
- **What remains.** After a disconnect, the app says what LifeBuckets still keeps and for how long: the registration record, operational logs carrying codes only, and backups. 05 and 11 supply the facts (commitment 3; PDF, page 3).
- **Nothing removed comes back.** A History copy the User removes in Drive is never uploaded again from its browser copy, and nothing the User removed is rebuilt silently (PDF, page 4).
- **The folder is the User's own.** A folder is bound to a User only when LifeBuckets confirms it's theirs; 05's owner check (ADR-12) does that (commitment 5).
- **Acceptance questions.** Question 8 becomes: "Through either permission, does LifeBuckets reach only the root folder the User shared and the files it created there, and nothing else in their Drive or in another User's folder?" A new question 12: "After disconnecting, can the User see in Google that LifeBuckets holds neither permission, and does it say what it still keeps?"
- **"Verifiable by Design"** now has Pablo's written words: the assignment's §10 and the PDF's fifth commitment.
- **Whole-screen help** stays as decided on 12 December. 04's criteria show that nothing off screen, and nothing without a question, is sent (commitment 4).
