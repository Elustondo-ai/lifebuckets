# Release safeguards

The September 2026 deployment plans set rules that each production change followed. The plans themselves are finished history. Their rules still describe how to change production without harming the owner's data, and the code now enforces some of them.

```mermaid
flowchart LR
    decide["Before creating resources<br/>Pablo decides sign-in, owner,<br/>initial data and region"]
    protect["Before exposing data<br/>owner-only rules deployed first"]
    inspect["Before publishing<br/>artifact inspected,<br/>backend ready first"]
    check["After publishing<br/>live checks recorded,<br/>local tests kept separate"]
    decide --> protect --> inspect --> check
```

*Figure: The four gates a production change passes, in order. Drawn from the deployment plans listed under Sources.*

## Decide before creating anything

- The environment's purpose, sign-in method, owner identity, initial data and database region are Pablo's decisions, taken before any cloud resource exists.
- Create a database, registry, identity or secret only if it is absent. If existing data turns up, keep it. The records report that the R1 owner initializer used create-only writes and refused to overwrite anything.
- Provision only the real owner and reviewed initial records. Never copy synthetic users, fixture labels, old passwords or legacy credential files.

## Protect data before exposing it

- Deploy the owner-only Firestore rules before any personal record or published page depends on them. R1 did this.
- A release changes rules or data only if its plan says so. The R2 and R3 records state that they changed neither; the R4 record does not say.

## Check before publishing

- The hosted build must have no active loopback endpoints, synthetic accounts or local-review labels. Inspect the built files, and repeat the unit, rules and browser checks after any configuration change.
- For the Assistant, deploy the backend first, confirm it refuses anonymous requests, and only then publish Hosting that calls it.
- **Code shows** the key goes into Secret Manager through standard input, is bound by version number, and only the runtime identity may read it. It is never a build argument or part of the image ([`deploy.py`](../../../scripts/chatkit/deploy.py)).

## Know what a release commits to

- Cloud Run and GPT usage cost money. Pablo enables billing; agents never pick a billing account.
- Hosting in Montréal does not mean OpenAI keeps data in Canada. Conversation text, and audio when dictating, goes to OpenAI.
- Any restart, rollout or scale-to-zero erases open chats.

## Before the SPRINT-013 four-step flow reaches production

The full list is on [page 34](34-sprint-013-production-release-preconditions.md): the two locks on `LIFEBUCKETS_DRIVE_FLOW` and the lift commit, the `lifebuckets.ca` domain, the consent screen and brand, production project setup, and the code and evidence. Production's runtime gets no Firebase Auth role (05 page 43). The production build leaves out the proof page (09).

## Check after publishing

Check HTTPS loading, sign-in, the owner's rows and open day, local color saving and offline reopening. For the Assistant, also check a greeting and follow-up, the return to the map, and that local edits survive, on desktop and phone. Record local tests and live observations separately ([live checks](06-acceptance-evidence.md)).

Sources at commit `5737a9b`, in `docs/07-planning/sprints/`: `sprint-001-read-only-life-map/09-deployment-scope-proposal.md`, `sprint-002-local-color-editing/04-production-deployment-tasks.md`, `sprint-004-chatkit-poc/05-hosted-deployment-plan.md` and `sprint-004-chatkit-poc/06-hosted-deployment-tasks.md`. Their status lines and commit approvals are not carried over.
