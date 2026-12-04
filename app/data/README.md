# Browser data

Start with the [browser session and tracker client](client.md). Its diagram follows a sign-in through the request to `/api/tracker` and shows when a trusted device can keep a read-only copy.

- The [map model](model.md) validates tracker rows and groups them into the view the life map renders.
- The [tracker cache](tracker-cache.md) keeps a saved copy for the signed-in account. Its [test companion](tracker-cache.test.md) explains how the cache handles corrupt data and sign-out cleanup.
- [config.ts](config.ts) selects the sign-in method and Firebase configuration. [local-colors.ts](local-colors.ts) supports the older local color-edit model described in the [model companion](model.md).
