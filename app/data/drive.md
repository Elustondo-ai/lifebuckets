# Google Drive

[Source: drive.ts](drive.ts) connects a Google Drive root folder (UI model pages 16 and 23, 05's pages 26 and 30). It covers the consent of the server's authorization-code flow, the server-side folder browser, setup with its `choose_tracker` step, the upload of earlier days, and Disconnect. No Google token ever reaches the browser. Routes and fields are T3's (`03fc949`), and every call carries the regId header.

```mermaid
sequenceDiagram
    participant P as Page
    participant W as Pop-up
    participant S as Server
    P->>S: POST /api/drive/connect {purpose} → {url}
    P->>W: open url; Google's consent
    W->>S: /api/drive/callback
    S-->>W: redirect to /?drive=connected
    W-->>P: postMessage the outcome, then close
    P->>S: GET /api/drive/folders?parent=… (pick the root)
    P->>S: POST /api/drive/setup → 409 choose_tracker, or linked
    loop each earlier day, ≤ 10 a minute
        P->>S: POST /api/drive/snapshots → status done
    end
```

*Figure: One pop-up, then the server's own Drive calls; the browser sends IDs and the local tracker as Sheet rows.*

| Name | Contract |
| --- | --- |
| `consentUrl`, `connectConsent(call, purpose)` | `POST /api/drive/connect {purpose}`: `connect`, `reconnect` or D3's `folder`; 403 `not_invited`, 409 `wrong_state`. The pop-up's outcome comes from the page loaded there, or from its address once back on this origin. A closed pop-up is `closed`, and a blocked one is `popup_blocked`. |
| `outcomeIn`, `relayConsentOutcome` | The callback's `/?drive=<outcome>`, only a known one: `connected`, `denied`, `account_mismatch`, `scope_missing`, `consent_needed`, `state_invalid`, `not_invited`, `google_unavailable` or `membership_changed`. In a pop-up, the page posts it to its opener and closes. |
| `listFolders(call, parent?)` | `{parent, folders}`, by parent; no parent is the top of My Drive. The screen keeps the path. |
| `checkFolderLink(call, link)`, `keepLink`, `takeLink` | SPRINT-013: whether LifeBuckets can open and edit the linked folder; and the link, kept for this tab while Google's approval takes over the window, read once. |
| `setupFolder(call, folderId or {link}, {choice?, tracker?, base?})` | Up to 300 KB. The local tracker goes as `{daily, lifebuckets}` rows, merged with `base`, the starter's kept cells, so Daily's other columns survive. With trackers in the root and no choice, it answers `choose` with them. `choice` is a tracker's ID (used as it is) or `new` (create from the tracker). A D3 member sends only the folder. `linked` carries `rootId`, `historyId`, `trackerId`, `created` and `trackerOutside`. Codes: `folder_invalid`, `verify_failed`, `not_invited`, `grant_ended` with its `reason`. |
| `uploadSnapshots(call, store, onProgress)` | Oldest first, one at a time, a start every 6 s at the soonest, each as Sheet rows merged with the store's kept cells. Only `status: "done"` marks a day uploaded. `rate_limited` waits 60 s, twice at most. Another failure stops the run, and the next resumes. |
| `disconnectDrive` | `{}` answers `{disconnected, state}`; `revoke_failed` changes nothing. |

Tests: [drive.test.md](drive.test.md).
