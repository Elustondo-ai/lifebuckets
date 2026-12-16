# SPRINT-013 phase 1: results for D to G

Status: **finished** on day 2, 15 December 2026, from 19:01 to 20:27 UTC on dev's commit `a938046`, following [page 28](28-sprint-013-phase-1-day-2-run-list.md). This page continues [page 24](24-sprint-013-phase-1-results.md), which holds rows 1 to 5, findings 1 to 8 and the go or no-go recommendation. The same rules apply: results come from what 00 relays from the proof's log lines, and this page holds no token, secret, email or file ID. Row numbers are [page 25](25-sprint-013-session-script.md)'s.

```mermaid
flowchart TB
    d["8: D1 to D6"] --> f1["9, 10: F1 to F3"] --> f4["11 to 15: F4, F5"] --> f6["16 to 19: F6"]
    f6 --> e["20: E1 to E3"] --> g["21 to 24: G1 to G6"]
    classDef done fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef skip fill:#fef3c7,stroke:#b45309,color:#1f2937
    class d,f1,f6,e,g done
    class f4 skip
```

*Figure: The rest of the session in page 25's order. Green is done; amber is done except row 13, which Pablo skipped.*

## Results

| Row | What happened | Meaning |
| --- | --- | --- |
| 8, D1 | Recorded: T1's grant created a Doc in Nested | `drive.file` creates in a subfolder T1 made by hand, inside the registered folder |
| 8, D3 | Passed: T1's grant made a subfolder in LB013-root with a Sheet inside it, both owned by T1, and the SA reached them | **Gate item met.** LifeBuckets can make its own subfolders, such as History |
| 8, D5 | Recorded: the SA moved Existing Doc into Nested, and T1's grant moved a file it created; both identities still reach the moved files | Moves inside the folder work for both identities |
| 8, D6 | Recorded: the SA listed D1 Doc, D3 folder and D3 Sheet | The SA sees everything D made. D4 hadn't run yet |
| 8, D4 | Recorded, run after D6: **the SA created "D4 folder" at the top of LB013-root**, against page 19's expectation. The create answered 200 with `ownedByMe` true, so the SA owns it; folders use no storage | Finding 7 on page 24. D6's second run listed D1 Doc, D3 folder, D3 Sheet and D4 folder |
| 8b, D4b | Day 2: the account's attempt to make a Sheet in the root was refused with 403 `storageQuotaExceeded` | **Passed.** The account can own a folder, as D4 showed, but not a file |
| 9, F1 | Passed after Private Doc and LB013-private were named by their links: neither the SA nor T1's grant reached Private Doc | An unshared file stays out of reach of both identities |
| 9, F2 | Passed: neither identity reached Shortcut out's target | A shortcut in the folder doesn't open its target |
| 10, F3 | Refused on the first try, within seconds of Pablo moving Moved Doc into LB013-private, and again at 30 seconds: the SA no longer reached it, and the check refused it | Moving a file out of the folder ends the SA's access at once |
| 11, F4 | T1's LB013-root registration from row 4b stood. The other five links were refused, each at the right check: LB013-private `folder_unreachable`; Existing Doc's link `folder_link_invalid`; LB013-viewer `folder_not_editable`; "Shared to t1" and LB013-T2-root `folder_not_owned`, by permission ID | Pablo's five binding checks hold on deployed dev. Drive shows the SA as owner of "D4 folder", as the API said |
| 12, F4 | LB013-root's link with one piece of evidence withheld each time, and every run refused: folder `not_a_folder`, capabilities `folder_not_editable`, owner and member `owner_unverified`, scan `folder_too_large` | Missing evidence fails closed at the right check; nothing failed open |
| 13 | **Not run.** On day 1, T1's window had only T1 signed in, and T1 already had a grant, so Google skipped the account choice and approved T1 again. On day 2, Pablo skipped it: "Skip, go to G" | Consent from a different account isn't shown live. Page 24's recommendation covers the gap |
| 14 | T2 connected. T2 then submitted LB013-root's link and was refused with `folder_not_owned` at the owner check | Another member can't register a folder they don't own |
| 15, F5 | Passed after New Sheet was named "T2 Sheet". The check, acting for T1, refused Private Doc, LB013-private, Shortcut out's target, Moved Doc and T2's sheet, each as `outside_root` with no Google call | Items outside T1's root are refused before Google is asked, even ones the SA can reach |
| 16, F6 | T2 made "T2 Inside" in LB013-root, through T2's Editor share, and registered it: refused with `folder_nested`, at the unclaimed check after the owner check passed | A member can't register a folder inside another member's root, even one they own |
| 17, F6 | T1 set its registration aside. T2 registered "T2 Inside": all six checks passed, 0 items. T1's LB013-root was then refused with `folder_contains_other`. T1 restored its registration, and T2's "Run root" answered `folder_nested` | **Passed.** A member can't register a folder that holds another member's root |
| 19, F6 | T2 registered LB013-T2-root, which replaced "T2 Inside". T2's Move dialog couldn't see LB013-root, so T2 moved LB013-T2-root into "T2 Inside", one level deeper in T1's root. T2's "Run root" answered `folder_nested`. T1's "Run discover" found 20 items, without LB013-T2-root or New Sheet. T2 then moved it back to My Drive | **Passed.** A root moved into another member's root stops working, and that member's map skips it. Question for 05: T1's items now include "T2 Inside", owned by T2 and unclaimed since T2's root replaced it |
| 18, F6 | With the scan limit at 1, T1's LB013-root was refused with `folder_too_large`. A first press without the limit re-registered T1's own root, as expected | **Passed.** A scan cut short fails closed |
| 20, E | About 18 hours after T1's consent. 00 simplified the step, so Pablo stayed signed in to Google. E1 passed: the SA listed the root and wrote a cell. E2 passed: the token was minted on the server from the stored grant, with only `drive.file` and `openid`. E3 passed: a Sheet was made in the root | **Passed.** The server works with no browser token. `earlierExpired` reads false only because E2 clears the cache first (*code shows*); after 18 hours any earlier token had expired |
| 21, G1 | T1 unshared LB013-root from the account. The repeated check was refused within 2 seconds: the account reached neither the root nor Existing Doc, and the root's state read `folder_unshared` | **Passed.** Unsharing ends access at once, and the endpoint tells "folder no longer shared" apart |
| 22, G2 | The first run got 404: the account couldn't see LB013-T2-root, whose sharing listed only T2 (finding 10). Pablo shared it again as Editor. The second run removed the account's own entry, and T2's dialog confirmed it | Recorded: the account can remove its own share, which answers 07's Q8. Disconnect and Close use it only after the user confirms (05's page 43) |
| 23, G3 | Clean run, with both of T1's grants live after "Disconnect first grant", Connect with consent and "Connect a second time". The first grant was revoked, and both refreshes then ended, which is the evidence. `createdAfterRevoke` read false only because the root check refused first, with `folder_unshared` after G1, so the create never ran as T1 (*code shows*). Earlier attempts were muddied by finding 9 | **Passed.** Recorded: one revoke ends every grant the account has for the client (finding 11) |
| 23, G4 | T1 connected again, and the new grant reached C1 Doc and C1 Sheet | Recorded: a new consent reaches files the old grant made |
| 24, G5 | T1 removed the app in Google Account's connections, listed under the dev site's address (finding 13). Sign-in and Drive access went together; the production entry was left alone. The refresh then ended | **Passed.** Google's own removal ends the grant |
| G6 | The endpoint answered `grant_ended` with no map. The logs show the account got 404 on Existing Doc and C1 Doc, and the member path stopped at `grant_ended` before recording, since the proof's error wrapper doesn't catch it (*code nit*, 09) | **Passed in substance:** neither path reached anything |

## Findings from day 2

9. **After a revoke, the first-grant record stays** (a proof bug, for 09). Google then approved a later Connect without a prompt, and no refresh token came back, so the record kept the dead token and the page said "Connected", with First grant: Yes. "Disconnect first grant" and then Connect fixed it, since `prompt=consent` applies once no record exists. So a revoke should delete the record, and a consent with no refresh token shouldn't count as connected (*inferred*).
10. **A move through a shared folder can drop LifeBuckets' share.** LB013-T2-root was shared with the account when T2 registered it. After it moved into "T2 Inside", inside a folder the account could also reach, and back to My Drive, the account had no access. Drive may have folded the direct share into the inherited one (*inferred*). "Run root" caught it, so the build's root check must notice a lost share and ask the member to share again (05).
11. **One revoke ends every grant the account has for the client** (G3). Page 23's rule applies: cleaning up an abandoned re-connect deletes the stored copy and never revokes. It also changes finding 8's fix: revoking a token refused as `account_mismatch` would end the other account's own LifeBuckets grant, if that account is a member. 05's page 43 now never revokes on a mismatch (page 24, finding 8). 05's google-verification check found that Google's web-server guide documents this: a revoke ends every scope granted to the project, for all its clients.
12. **Members can miss the Drive box on Google's consent.** Twice after a revoke, Connect answered `scope_missing`, because the Drive box on Google's granular screen was left unticked. The refusal works, but the build needs a retry screen that says which box to tick.
13. **Google shows the dev site's address, not the brand,** on the consent screen and in Google Account's connections. Brand verification must set the name members see; the google-verification specialist checks it with 05.
