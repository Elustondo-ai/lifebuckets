# Offline shell and update notice

[Source: OfflineShell.tsx](OfflineShell.tsx) registers the worker that [build-shell.mjs](../../e2e/build-shell.md) generates, and tells a tab when a new release has taken over. Both [home.tsx](../routes/home.md) and [assistant.tsx](../routes/assistant.md) render it. Specification: 08's page 27, fix 5.

```mermaid
sequenceDiagram
    participant T as Tab
    participant W as New worker
    T->>T: read own version from meta lifebuckets-shell
    W-->>T: controllerchange (it activated and claimed the tab)
    alt the tab had a worker before
        T->>W: {type: "version"} over a MessageChannel
        W-->>T: {type: "version", version}
        T->>T: differs from the tab's own? show the notice
    else first install
        T->>T: nothing to say
    end
```

*Figure: How a tab learns that a new release is live. It never reloads by itself.*

## Behavior

- The notice reads "A new version of LifeBuckets is ready." with a Reload button that calls `location.reload()`. Nothing asks to close tabs.
- A worker that does not answer within 3 seconds gives no version, so no notice.
- While the tab is visible, it calls `registration.update()` at most once every 10 minutes (a one-minute timer and `visibilitychange` check the time).
- Without service workers it says "Offline app reopening is unavailable in this browser."; a failed registration says "The app shell could not be saved. Offline reopening may be unavailable."

The release that ships this still loads through the old worker, so for that release a new version can take two reloads (page 27). Tests: [app.spec.md](../../e2e/app.spec.md), "a new release shows after one reload while another tab stays open".
