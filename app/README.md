# LifeBuckets browser app

The browser app has two pages, the life map at `/` and the Assistant at `/assistant`. [routes.ts](routes.ts) maps URLs to pages. [root.tsx](root.tsx) supplies the HTML document and renders the active page.

| Folder | Start here when you want to know… |
| --- | --- |
| [routes](routes/README.md) | Which screen does a user see after opening a URL or signing in? |
| [features](features/README.md) | How does the user interact with the map or chat? |
| [data](data/README.md) | Where do the rows come from, and what happens to them offline? |
| [shell](shell/README.md) | How does an open tab learn that a new release is ready? |

To trace a sign-in, open the [home route diagram](routes/home.md), then follow the request in the [browser client diagram](data/client.md).
