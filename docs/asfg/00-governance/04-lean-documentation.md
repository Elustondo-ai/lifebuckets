# Lean documentation: what to archive, what to change, and how to measure it

**Author:** 00 Governance (Claude), 16 December 2026, at commit `e2efec5`.
**For:** Pablo and Codex.
**Status:** a proposal. Pablo chose the wiki for the archive and asked for this plan on 16 December. Nothing has been moved, and no rule has changed.

## The short version

1. **Archive now:** 369 of the 636 pages in `docs/`, 199,000 words. That takes `docs/` from 450,000 words to about 252,000, and nothing the code, the tests or the open sprint points to is touched.
2. **From now on:** a sprint isn't closed until its lasting facts are in the living pages and the rest is in the wiki.
3. **Change the rules that make pages:** today any role can write a page at any time, and no rule retires one.
4. **Measure context health at each sprint close,** with seven automatic numbers and one real test: can a fresh agent answer ten questions from a short starting set?

The aim is about **100,000 living words**, plus a **starting set of at most 10,000** that answers most questions. Archiving alone doesn't get there. The rest comes from shortening pages, folder by folder.

## 1. What to archive now

Each of the 12 specialists sorted their own folder on 16 December. I matched their answers to the files, sorted the older folders they weren't asked about, and held back every page that something still depends on.

| Group | Pages | Words | What to do |
| --- | --- | --- | --- |
| **Ready** | 351 | 181,000 | Move to the wiki |
| **Copy facts first** | 18 | 17,000 | Copy a few facts to a living page, then move |
| **Wait** | 53 | 51,000 | Stay for now; reasons below |
| **Living** | 214 | 200,000 | Stay; shortened later |

The exact files are in [04-archive-list.txt](04-archive-list.txt), one path per line, with 106 attachments (images, slides and their text, 5.4 MB).

### What moves, by folder

| Folder | Pages | Words | What they are |
| --- | --- | --- | --- |
| 01 Context | 22 | 9,700 | 09–11 and 14–28: old sources, migration records and sprint alignment |
| 02 Purpose | 9 | 5,400 | 04–08: early outcomes, migration sources, sprint rescopes |
| 03 Use cases | 12 | 7,900 | 10–15, 17 and 21: migration, reviews, scenarios for the dropped Picker |
| 04 Criteria | 9 | 5,400 | 08–10, 12 and 15: migration, early sprint reviews |
| 05 Architecture | 26 | 15,800 | 06, 07, 09–19, 28, 35, 37 and 38, with two older decision folders |
| 06 Proof of concept | 15 | 10,800 | 05–15: the Assistant and SPRINT-012 proofs |
| 07 Planning | 47 | 34,400 | 01, 02, 06–09, 11–40, 42, 43 and 47, and the SPRINT-006 review |
| 07 older folder | 24 | 9,600 | Plans for sprints 001 to 005 |
| 08 Specs | 61 | 43,300 | 01–07, 09–22, 28–31, 33 and 34; GUI 11 and 31; UI model 09 and 12; the v2 screen proposal; drafts and slides |
| 09 Build and test | 22 | 14,800 | 04–06 and 08–15, SPRINT-010 evidence, screen-code reviews |
| 09 older folders | 10 | 3,200 | Sprint 002 to 004 reports |
| 10 Review | 20 | 10,900 | 03–07, 09 and every sprint 006 and 010 review |
| 11 Operations | 28 | 16,100 | 06, 08, 10–15, 17, 18, 23–25 and 27, push-to-deploy details, drafts |
| 12 Observability | 6 | 2,600 | 02 and 06 |
| Other older folders | 58 | 8,700 | The first docs structure and its blank templates (my choice; no specialist owns them) |

Each numbered folder's 2 December status report (4 pages) goes too, and so do sub-pages such as 07's 02.1 to 02.3.

### Copy these facts out first

| From | Copy to a living page |
| --- | --- |
| 07's 23, 36, 39, 40 and 42; GUI 11 and 31; UI model 09; v2's 06 | **Decisions:** what Pablo decided, the date, and what was turned down. The code still cites some by number, such as D3 |
| 10's eight sprint 006 and 010 reviews | **Open items:** AC14, AC15 and AC33 are still unverified, and N1 carries forward |
| 01's page 14 | **Glossary:** the naming quirks |

The open-items page should also take 11's clean-up list (page 32) and the eight browser tests that still fail, since no page lists those today.

### Why 53 pages wait

| Reason | Pages | When they can go |
| --- | --- | --- |
| SPRINT-013 is open | 28 | When it closes |
| They define criteria that tests or code still cite, such as S012-AC03 | 10 | When the criteria that still apply are in one short page |
| The code cites them by page number | 8 | When those notes no longer use page numbers |
| Another file links to them, mostly the main README | 7 | When those links are updated |

### How to move them

The wiki doesn't exist yet. GitHub creates it only after someone saves a first page on the website, so **Pablo does that once**: repository, Wiki, New Page, Save.

1. **Mark today's version** with a Git tag, `docs-before-lean-2026-12-16`. It's the safety net: every page stays readable there with its links working.
2. **Copy the facts** in the table above to their living pages.
3. **Check for private details.** The wiki is public, like the repository. One page holds a personal email address, which should be removed first.
4. **Rename while copying.** 109 of the pages share a file name with another one (46 are called README), so each gets its folder in its name, such as `07-planning--24-daily-cycle-sprint-proposal`.
5. **Add an index page** by folder and by sprint, and one line at the top of each page: "Archived 16 December 2026. Not current. Don't use it as a source for new work."
6. **Compare before deleting:** the same number of pages and words in the wiki as in the list.
7. **Delete from the branch in its own commit,** and repoint the 443 links that living pages make to them. Afterwards the tests still pass and there are no more broken links than today's 39.

## 2. What to archive from now on

**The test for every page: would someone make a wrong change without it?** If not, it goes to the wiki.

| Kind of document | Stays while | What lasts, and where | Then |
| --- | --- | --- | --- |
| Sprint plan, brief, task table | The sprint is open | Decisions → decisions page | Wiki at sprint close |
| Alignment, review, handoff | Its findings are open | Findings still open → open items | Wiki at sprint close |
| Experiment plan, script, log | The question is open | The answer, in a few lines → facts page | Wiki when answered |
| Test evidence, release record | It's the latest one | Nothing; test results come from the test run | Wiki when replaced |
| Options and comparisons | No option is chosen | The choice and why → decisions page | Wiki when decided |
| Screen or design version | It matches the app | Nothing | Wiki when replaced |
| Slides and status reports | They've been presented | Nothing | Wiki right after |
| Acceptance criteria | The feature exists | Numbers never change or get reused | Only when the feature is removed |

**Never archived:** Pablo's decisions, security and privacy rules, criteria that still apply, open items, how to deploy and roll back, and the current design.

**At each sprint close,** in this order: move the lasting facts, update the open items, send the rest to the wiki, then record the health numbers (section 4). The sprint closes only after that.

**Wiki rules:** it's read-only history. Agents don't search it or cite it unless Pablo asks. Corrections go to the living page, never to the archive.

## 3. Rules to change

| Today | Change to | Why |
| --- | --- | --- |
| Any role may save pages without a sprint or approval | **A page needs a change.** Add one only when the current change needs it; otherwise edit an existing page | Code is gated and pages aren't, so pages grew faster |
| No rule retires a page | **A sprint closes only when its pages are retired** (section 2) | 166 pages from closed sprints were still in `docs/` |
| At most 50 lines a page | **A word budget per folder.** Going over means shortening something first | The limit made many small, dense pages; it never limited the total |
| Every code file has its own page | **One short page per folder,** a few lines at the top of each file, and separate pages only for sign-in, permissions, user data and account deletion | 134 notes, 49,000 words, mostly repeating the code |
| Every substantial page has a visual, checked by eye | **A visual only where it explains better than words** | 416 pages carry one |
| Planning copies other roles' text word for word | **Each fact has one home;** others link to it | Copies go stale |
| Read the session policy again on every turn | **Read it once per session,** and again only if it changes | It's paid for on every message |
| Record a fingerprint of every edited page | **Stop.** Git already records every edit | One log file is 40,000 lines long |
| Twelve roles each write their own view | **One page per change,** which the others comment on | SPRINT-012 and SPRINT-013 each have pages in nine folders |

One correction to what I told Pablo earlier: exact copying is a small problem. Only 233 sentences appear on more than one page, about 1.5% of the words. What repeats is the same subject retold by each role, which is why the last row matters more than the copying row.

### Word budgets

| Folder | Today | After the move | Budget |
| --- | --- | --- | --- |
| 08 Specs | 125,000 | 82,000 | 40,000 |
| 05 Architecture | 49,000 | 33,000 | 15,000 |
| 04 Criteria | 44,000 | 39,000 | 8,000 |
| 03 Use cases | 24,000 | 16,000 | 7,000 |
| 07 Planning, with its older folder | 62,000 | 18,000 | 7,000 |
| 11 Operations | 33,000 | 17,000 | 5,000 |
| 01, 02, 06, 09, 10 and 12 together | 101,000 | 44,000 | 14,000 |
| 00 Governance and other older folders | 12,000 | 3,000 | 4,000 |
| **Total** | **450,000** | **252,000** | **100,000** |

Most budgets are the specialists' own estimates, rounded. I set two lower: 08, which proposed 71,000 mainly because the code cites its pages, and 04, which expects 5,000 once SPRINT-013 closes.

### Text to add to `AGENTS.md`

> **Documentation.** These rules replace the ASFG documentation rules in this project.
> 1. Start with the starting set. Open other pages only when the task needs them. Don't read the wiki unless Pablo asks.
> 2. Don't create a page unless the current change needs it. Edit an existing one first.
> 3. Each fact has one home. Link to it; don't retell it.
> 4. Explain code at the top of its file. Write a separate page only for a folder, or for sign-in, permissions, user data and account deletion.
> 5. Stay within the folder's word budget. If you're over, shorten something first.
> 6. A sprint closes only after its lasting facts are in living pages and the rest is in the wiki.
> 7. Never archive Pablo's decisions, security rules, criteria that still apply, or open items.

**Where to change them.** `asfg/` here is a copy of the `asdg2` repository, and some of these rules are also built into ASFG's scripts and tests. I'd try the text above in LifeBuckets for three changes, then take what worked to ASFG. That would also be the time to ship projects a lighter `asfg/`: about 30,000 of its 129,000 words are its own tests and notes on its scripts.

## 4. How to measure context health

Healthy context means an agent finds the right facts quickly, doesn't act on old ones, and doesn't spend most of its reading on process.

### Seven automatic numbers

| Number | Today | After the move | Goal | Act when |
| --- | --- | --- | --- | --- |
| Living words in `docs/` | 450,000 | 252,000 | 100,000 | It grows two sprints in a row |
| Words an agent must read before it starts | 4,400 | 4,400 | 2,000 | Over 5,000 |
| Documentation words per line of app code | 21 | 12 | 5 | Over the last sprint's number |
| Commits that change only documentation | 41 of 97 since 20 November | – | Under 1 in 5 | Over 1 in 3 |
| Closed-sprint pages still in `docs/` | 166 | 37 | 0 | Any, two weeks after a close |
| Broken links between pages | 39 | 39 or fewer | 0 | Any new one |
| Words in notes beside the code | 49,000 | 49,000 | 15,000 | It grows faster than the code |

These take a few seconds to count. I used throwaway scripts for today's numbers, and they aren't in the project.

### The real test: ten questions to a fresh agent

Small isn't the same as useful, so once per sprint a new agent with no history gets only the starting set and ten questions. It may open other pages, and we count how many words it needs.

1. Which Google permission does Connect ask for, and which one is forbidden?
2. Who owns the tracker file, and who made it?
3. What happens to a user's files when they close their account?
4. Where is an open day kept before Drive is connected?
5. What must never appear in a log?
6. What deploys to dev and to production, and what tests run first?
7. How do you undo a bad release?
8. Which tests fail today, and why?
9. What did Pablo decide about sharing a folder, and what did he turn down?
10. What isn't built yet in the current sprint?

| Result | Goal | Act when |
| --- | --- | --- |
| Right answers | 9 of 10 | Under 8: something needed is missing or hard to find |
| Wrong answers given with confidence | 0 | Any: an old page is misleading, so fix or archive it |
| Words read | Under 15,000 | Over 25,000: the starting set isn't doing its job |

**This hasn't been run yet,** and the starting set doesn't exist. Running it once before the archive and once after would show whether the move helped or lost something. Two or three questions should change each sprint, so the pages aren't written to pass the test.

### Who, when and where

- **When:** at each sprint close, and after a large change to the documentation.
- **Who:** whoever closes the sprint counts. A different agent marks the ten answers.
- **Where:** one row per sprint in a single table on this page. No new report.
- **What happens on a bad number:** one fix before the next sprint starts, not a new process.

| Date | Living words | Read first | Words per code line | Docs-only commits | Old sprint pages | Broken links | Notes | Ten questions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 16 December 2026 | 450,209 | 4,402 | 21 | 41 of 97 | 166 | 39 | 48,858 | Not run |

## Order of work

1. Pablo tests Connect on dev. It's the product step, and this plan shouldn't delay it.
2. Pablo saves the first wiki page.
3. Run the ten questions once, for a starting point.
4. Copy the facts, tag, move the 369 pages, and repoint the links.
5. Write the starting set, and add the rules to `AGENTS.md`.
6. Shorten one folder at a time, 08 first, as changes touch it.
7. When SPRINT-013 closes, its 28 waiting pages are the first use of the new rule.

Pablo decided on 16 December not to build the design-to-code check for now. Pages that code cites by number stay where they are, so this plan doesn't break those notes.
