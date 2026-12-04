# Shared browser shell

Both pages render [OfflineShell](OfflineShell.md). Its sequence diagram shows how a tab checks the service worker’s version and offers a Reload button when a new release takes over.

[base.css](base.css) supplies the shared styles loaded by the [app root](../root.tsx). For the tracker data available offline on a trusted device, see the [tracker cache](../data/tracker-cache.md).
