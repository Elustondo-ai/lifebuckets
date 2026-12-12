# Google Drive tests

[Source: drive.test.ts](drive.test.ts) runs the calls against a fake server and a fake pop-up host, in Vitest's Node environment; no Google call is made.

```mermaid
flowchart LR
    t["drive.ts"] --> f["fake ApiCall, pop-up host,<br/>memory store, test clock"] --> e["expect"]
```

*Figure: The consent, the folder steps and the upload, with their clocks and messages faked.*

| Case | What it shows | Spec |
| --- | --- | --- |
| Consent | `/connect` with its purpose; a message from another origin ignored; the relayed outcome taken; the pop-up closed. | UI model 16, T3 |
| Address | `/?drive=` read from the pop-up once it is back here; a closed pop-up is `closed`. | T3 |
| Refusals | A blocked pop-up, a bad URL, `not_invited`, `wrong_state`. | AC05 |
| Outcomes | Only known outcomes read; one relayed to the opener, which then closes. | T3 |
| Folders | By parent, the top without one. | UI model 16 |
| Setup | The local tracker as rows; `choose`; a found tracker used with no local work sent; `new` with the tracker. | AC06, UI model 24 |
| D3, size, refusals | Only the folder; 300 KB; `folder_invalid`, `verify_failed`, `not_invited`, `grant_ended` with its reason. | T3 |
| Disconnect | `{disconnected}`; `revoke_failed`. | UI model 23 |
| Upload | One at a time as rows, 6 s apart, marked only when done, kept in the browser. | D6 |
| Retries | 60 s after `rate_limited`; another failure stops; the next run sends only the rest. | D6, T3 |

Run with `npm run test:unit`.
