# Browser data

Start with the [browser session and tracker client](client.md). Its diagram follows a mark through the queue and a phase event through the tracker, and says what a trusted device keeps.

- The [map model](model.md) validates tracker rows and groups them into the view the life map renders.
- The [changes queue](queue.md) holds marks and reflections the tracker does not have yet and sends them in batches, with 05's timing and retries. Its [test companion](queue.test.md) runs the loop on a fake clock.
- The [tracker cache](tracker-cache.md) keeps a saved copy and the queue for the signed-in account on a trusted device. Its [test companion](tracker-cache.test.md) explains how the cache handles corrupt data and sign-out cleanup.
- The [assistant calls](assistant.md) ask the read-only question and turn a recording into text; [tests](assistant.test.md).
- Sprint 012: the [registration](registration.md) is read first; a local member's work lives in the [local store](local-store.md) under the [local rules](local-rules.md), the server's rules in TypeScript; [Google Drive](drive.md) connects a root folder and uploads earlier days; [closing an account](account.md) builds the local download and makes the two server steps. Each has its test companion, and so does the [client](client.test.md).
- [config.ts](config.ts) selects the sign-in method and Firebase configuration. [local-colors.ts](local-colors.ts) supports the older local color-edit model described in the [model companion](model.md).
