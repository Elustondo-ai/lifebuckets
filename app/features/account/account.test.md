# Account screen tests

[Source: account.test.ts](account.test.ts) renders the account screens with stub actions, in Vitest's Node environment.

```mermaid
flowchart LR
    s["each screen, stub actions"] --> r["renderToStaticMarkup"] --> e["expect: GUI pages 26 to 33's texts and names"]
```

*Figure: The markup is checked against the specs' exact texts and accessible names.*

| Case | What it shows | Spec |
| --- | --- | --- |
| Register | The two buttons, the note, offline, Registering…; no account, with the former-link line. | GUI 26, AC01 |
| Local | The notice with and without Drive, offline; the missing copy with Sign out only; a full store's download. | GUI 27, AC03 |
| Connect | The explanation before anything moves; offline; D3's folder step; the folder browser; starting at picking. | GUI 28, 29 |
| Menu | Each exit's line by mode; Reconnect; no Close day; no display name shows "Signed in with Google", never an email. | GUI 32, S006-AC17 |
| Approval | Both reasons, not invited, the upload band. | GUI 32 |
| Close account | Both kinds of account, waiting changes, the closed screen and its sharing steps. | GUI 30 |
| Confirm | A modal with Cancel. | GUI 33 |

Run with `npm run test:unit`.
