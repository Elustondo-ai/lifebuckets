# Old docs disposition: stages 05 and 08

Part of the [disposition record](23-disposition-summary.md), which explains the outcomes and shows the totals. This unit covers 30 of the 152 tracked files, cited at commit `5737a9b`.

| Old file (under `docs/`) | Outcome | Where it went, or why not |
| --- | --- | --- |
| `05-high-level-architecture/README.md` | dropped | navigation page only; replaced by its ASFG folder README |
| `05-high-level-architecture/agent-communication.md` | migrated | [05/07](../05-high-level-design-and-architecture/07-agent-collaboration-principles.md) |
| `05-high-level-architecture/architecture.md` | migrated | [05/01](../05-high-level-design-and-architecture/01-architecture-at-a-glance.md), [05/08](../05-high-level-design-and-architecture/08-documented-versus-built.md) |
| `05-high-level-architecture/cloud-run-scaling.md` | migrated | [05/05](../05-high-level-design-and-architecture/05-scaling-and-state.md) |
| `05-high-level-architecture/components/README.md` | dropped | empty placeholder ("No components are defined yet") |
| `05-high-level-architecture/components/responsibility-cards/README.md` | dropped | one-line placeholder |
| `05-high-level-architecture/data-model.md` | migrated | [08/05](../08-low-level-design/05-data-contract.md); parked tracker concepts → [13](13-how-the-owner-works-today.md) |
| `05-high-level-architecture/long-term-architecture.md` | migrated | [05/06](../05-high-level-design-and-architecture/06-proposed-evolution.md) |
| `05-high-level-architecture/mockups/README.md` | migrated | review rule → [16-life-map-design-origins.md](16-life-map-design-origins.md) |
| `05-high-level-architecture/mockups/assistant-chatkit-desktop-chat.png` | copied | [images/mockups/assistant-chatkit-desktop-chat.png](images/mockups/assistant-chatkit-desktop-chat.png) |
| `05-high-level-architecture/mockups/assistant-chatkit-desktop-welcome.png` | copied | [images/mockups/assistant-chatkit-desktop-welcome.png](images/mockups/assistant-chatkit-desktop-welcome.png) |
| `05-high-level-architecture/mockups/assistant-chatkit-phone-chat.png` | copied | [images/mockups/assistant-chatkit-phone-chat.png](images/mockups/assistant-chatkit-phone-chat.png) |
| `05-high-level-architecture/mockups/assistant-chatkit-phone-welcome.png` | copied | [images/mockups/assistant-chatkit-phone-welcome.png](images/mockups/assistant-chatkit-phone-welcome.png) |
| `05-high-level-architecture/mockups/assistant-chatkit.html` | dropped | executable prototype, which ASFG treats as implementation; look kept in copied images, behavior in [17](17-assistant-mockups.md) |
| `05-high-level-architecture/mockups/assistant-chatkit.md` | migrated | [17-assistant-mockups.md](17-assistant-mockups.md), [03/08](../03-system-model-and-use-cases/08-scenario-chat-and-dictate.md) |
| `05-high-level-architecture/mockups/assistant-dictation-desktop-listening.png` | copied | [images/mockups/assistant-dictation-desktop-listening.png](images/mockups/assistant-dictation-desktop-listening.png) |
| `05-high-level-architecture/mockups/assistant-dictation-phone-transcript.png` | copied | [images/mockups/assistant-dictation-phone-transcript.png](images/mockups/assistant-dictation-phone-transcript.png) |
| `05-high-level-architecture/mockups/assistant-dictation.html` | dropped | executable prototype, which ASFG treats as implementation; look kept in copied images, behavior in [17](17-assistant-mockups.md) |
| `05-high-level-architecture/mockups/assistant-dictation.md` | migrated | [17-assistant-mockups.md](17-assistant-mockups.md), [03/08](../03-system-model-and-use-cases/08-scenario-chat-and-dictate.md) |
| `05-high-level-architecture/mockups/category-status-matrix-original.png` | copied | [images/mockups/category-status-matrix-original.png](images/mockups/category-status-matrix-original.png) |
| `05-high-level-architecture/mockups/category-status-matrix.md` | migrated | [16-life-map-design-origins.md](16-life-map-design-origins.md) |
| `05-high-level-architecture/reference/README.md` | dropped | one-line placeholder |
| `05-high-level-architecture/uml/README.md` | dropped | one-line placeholder with no diagrams |
| `08-low-level-design/README.md` | dropped | navigation page only; replaced by its ASFG folder README |
| `08-low-level-design/acceptance/README.md` | migrated | [08/03](../08-low-level-design/03-acceptance-scenarios.md) |
| `08-low-level-design/acceptance/business-day.feature` | migrated | [08/03](../08-low-level-design/03-acceptance-scenarios.md) (scenarios kept word for word) |
| `08-low-level-design/acceptance/offline-and-ownership.feature` | migrated | [08/03](../08-low-level-design/03-acceptance-scenarios.md) (scenarios kept word for word) |
| `08-low-level-design/acceptance/screen.feature` | migrated | [08/03](../08-low-level-design/03-acceptance-scenarios.md) (scenarios kept word for word) |
| `08-low-level-design/requirements.md` | migrated | [08/01](../08-low-level-design/01-requirements.md) |
| `08-low-level-design/taxonomy.json` | stays (code) | code reads the taxonomy (scripts still name a missing older path); described in [14](14-taxonomy-origins.md) and [08/04](../08-low-level-design/04-taxonomy.md) |
