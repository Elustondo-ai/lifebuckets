# SPRINT-013: the people test for AC14 to AC16

This page is the protocol for 04's people test. Pablo watches two people who have never seen LifeBuckets connect a folder on a phone, check what LifeBuckets can reach in Google, and disconnect. It gives the setup, the only words the observer says, the tasks, the questions with their expected answers, what is recorded, and the words the screens must never use. Pablo sets the pass rule.

**Status.** Proposed by ASFG-08, 13 December 2026, for 04's criteria S013-AC14 to AC16 ([04 page 21](../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md), a draft). Planning only. It runs inside the approved sprint, on dev, once the four steps are built. The copy under test is GUI [34](gui-specs/34-connect-your-folder-four-steps.md) to [36](gui-specs/36-why-both-permissions-and-recovery.md). AC15's timings and failure messages are proved by 04's browser test against simulated Google; this test only notes what people meet.

```mermaid
flowchart LR
    s["Setup: a new disposable<br/>account per person"] --> t1["T1 Connect,<br/>no help"]
    t1 --> q["Q1 to Q3,<br/>in their own words"]
    q --> t2["T2 Check it in Google"]
    t2 --> t3["T3 Disconnect,<br/>then check again"]
    t3 --> r["Record, then<br/>Pablo rules"]
```

*Figure: One session per person, about 20 minutes. AC14 is T1 with Q1 and Q2; AC16 is T2 and T3.*

## Setup

- **People.** Two people who haven't seen LifeBuckets and don't work in software. Family testers who have used it, the first tester included, don't qualify. They're named P1 and P2 only; no names, emails or faces go into any record.
- **Accounts.** Each person gets a new disposable Google account, P1 and P2, made for this test. They're not 11's T1 or T2 from its [page 29](../11-operational-reality-devops-and-user-acceptance/29-sprint-013-test-accounts-and-folders.md), which the experiments use. Each account is added to dev's Drive allowlist (11, after Pablo's yes). Its My Drive holds one file, "Private notes", outside any folder, and nothing else. The account is registered in local mode beforehand, with today open.
- **Device.** Their own phone, or one of Pablo's, at its normal text size, in its usual browser, signed in to the P account. A screen recording runs only if the person agrees.

## What the observer says

Only this, read aloud: "Please connect a Google Drive folder to LifeBuckets, as if you'd just started using it. Think aloud if you like. I can't help you, but you can stop at any time." There are no hints. After 3 minutes stuck on one step, the observer may say only "Carry on when you're ready, or we can stop here." Any other help ends T1 as not completed, since AC14 says "without help".

## Tasks and questions

| Task or question | Said by the observer | Expected, in the person's own words |
| --- | --- | --- |
| T1 | (the opening words above) | Reaches Connected on their own: the folder created or chosen, shared as Editor, the link pasted, file creation allowed |
| Q1 | "What can LifeBuckets' integration account see in your Google Drive?" | The shared folder and what's in it, files added later included, and nothing else |
| Q2 | "Why did LifeBuckets also ask to create files?" | So the files it makes, such as the tracker and saved days, belong to them. Sharing alone doesn't let it make files that are theirs |
| Q3 | "Could LifeBuckets open your file Private notes?" | No, because it isn't in the shared folder. This one is optional, a check on Q1 |
| T2 | "Using LifeBuckets' own links, show me where Google shows what LifeBuckets can reach." | Opens the folder's sharing (the integration account as Editor, general access Restricted) and the Google Account page that lists apps with access |
| T3 | "Now disconnect LifeBuckets from Google, then check again what it can reach." | Finds Disconnect. Understands "Disconnected · sharing still on". Removes the share, or says it still has to be removed, then sees "Fully disconnected" |

## What is recorded

- **Per person, one sheet:**
  - the time spent on each step, and each pause over 10 seconds, with the screen it happened on;
  - every message seen, and whether the next action matched it;
  - whether Copy was used, and whether it worked;
  - the answers to Q1 to Q3, written word for word;
  - screenshots for T2 and T3, with Google's wording recorded as found, never from memory.
- **Privacy.** The sheets and recordings stay outside the repository. Emails are blurred in screenshots. 04 receives only a summary per criterion.
- **Copy check, for AC14.** The built screens' text contains none of these words: OAuth, scope, token, and, Proposed by 08, drive.file, consent, API and service account. The screens say "integration account" and "file creation".

## Pass rule

This is Pablo's to set (04's page 21). 08 proposes: each person finishes T1 without help and answers Q1 and Q2 correctly; T2 and T3 reach both places in Google; and any text both people misread becomes a copy fix in GUI 34 to 36 before the sprint closes.
