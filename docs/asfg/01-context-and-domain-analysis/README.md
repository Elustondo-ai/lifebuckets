# LifeBuckets context

LifeBuckets is a personal web application for looking after one's whole life as a map of categories and "luckets". A separate Assistant lets the owner chat with GPT.
This folder describes the setting the application works in: who uses it, the words it uses, the services it relies on, the constraints that shape it, and where each claim comes from.

**Baseline.** The code and documents were read at commit `5737a9b` on branch `asfg/team/001` on 30 November 2026. Nothing was built, tested, run or deployed for this review.
**Correction, 8 December 2026.** Pages 01 to 10, 13, 14, 15 and 20 were corrected against the code at `2cf4df1` on `dev`. Since Sprint 006 the life map comes from each user's Google Sheets tracker, not from Firestore, and Close day exists. Points marked "proposed for Sprint 009" come from the daily-cycle sprint draft, which has not started. The other pages still describe `5737a9b`.
**Status.** This context package is proposed by ASFG-01 (Context) for review. No human has reviewed or accepted it.

## Reading order

| Document | What it answers |
| --- | --- |
| [What LifeBuckets is](01-what-lifebuckets-is.md) | Who uses it and what its two screens do, with screenshots |
| [System context](02-system-context.md) | Which services it uses, where the trust boundaries are, and how the local and production environments differ |
| [People and stakeholders](03-people-and-stakeholders.md) | Who is involved and what each party cares about |
| [The life map domain](04-domain-model.md) | Categories, luckets, condition, action and the open day |
| [Glossary](05-glossary.md) | The same term in the documents, the code and on screen |
| [External dependencies](06-external-dependencies.md) | Platforms, libraries, versions and tools |
| [Data and privacy constraints](07-data-and-privacy-constraints.md) | How personal data is protected, and where |
| [Assistant and operating constraints](08-assistant-and-operating-constraints.md) | Chat limits, hosting limits, release and test rules |
| [Documents versus code](09-documents-versus-code.md) | Where the documented intent and the code differ |
| [Repository drift](10-repository-drift.md) | Broken paths and stale records |
| [Sources and provenance](11-sources-and-provenance.md) | What was read and how far each source can be trusted |
| [Uncertainties and handoffs](12-uncertainties-and-handoffs.md) | Open questions, assumptions and proposals for other stages |
| [How the owner works today](13-how-the-owner-works-today.md) | Review rhythms, existing tools and earlier systems (migrated) |
| [Where the taxonomy came from](14-taxonomy-origins.md) | How the categories and luckets reached the stored rows (migrated) |
| [How LifeBuckets got here](15-project-history.md) | Timeline, product baseline and methodology lineage (migrated) |
| [Where the life map's look came from](16-life-map-design-origins.md) | The owner's concept image and how the design changed by Sprint 003 |
| [The Assistant mockups](17-assistant-mockups.md) | The Sprint 004–005 mockups compared with what was built |
| [Evidence: Sprints 001–002](18-evidence-sprints-001-002.md) and [Sprints 003–004](19-evidence-sprints-003-004.md) | Screenshots and test logs kept from the old folders |
| [Sprint details no other page keeps](20-sprint-details-kept.md) | The Sprint 001 build order, test accounts and small rules, checked against the code |
| [How the September work was organized](21-sdlc2-working-method.md) | The SDLC2 sprint steps, areas and forms |
| [Release identifiers](22-release-identifiers.md) | Build IDs, image digests and file hashes for releases R1–R4 |
| [What happened to every old document](23-disposition-summary.md) | One outcome for each of the 152 old files, and what to check before deleting them |

## How claims are labeled

- **Code shows**: read directly in the source at the baseline commit.
- **Documents report**: stated in existing project records and not re-checked here, including all cloud and deployment facts.
- **Inferred**: reasoned from the above, and said so where it appears.
- **Unknown**: no evidence available here.

The older, pre-ASFG context lived in `docs/01-context-and-domain-analysis/` and `docs/reference/`. Documents 13–15 migrate what was still worth keeping from them, rewritten and checked against the code.
This package does not depend on the old folders. It cites them by path at commit `5737a9b`, and the screenshots it shows are copied into [`images/`](images/).
The main picture is the [system context diagram](02-system-context.md).
