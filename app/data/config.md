# Browser configuration

[Source: config.ts](config.ts) decides, at build time, which Firebase project the browser app talks to and how users sign in. Every other browser module reads `config`; nothing else chooses a project.

```mermaid
flowchart LR
    env["import.meta.env<br/>(MODE, VITE_*)"] --> r["readConfig"]
    r -->|"no VITE_APP_ENV=production"| local["Local: demo-lifebuckets emulator,<br/>email and password"]
    r -->|"MODE hosted"| prod["lifebuckets-bd43d only"]
    r -->|"MODE hosted-dev"| dev["lifebuckets-dev only"]
```

*Figure: Local builds always use the emulator. A hosted build is tied to one of the two approved projects by its build mode.*

## Responsibilities

| Name | Responsibility |
| --- | --- |
| `APPROVED_PROJECTS` | The two hosted projects and each one's own sign-in domains: `lifebuckets-bd43d` (production) and `lifebuckets-dev` (the dev environment, Sprint 007). |
| `BUILD_TARGETS` | Ties each hosted build mode to one project: `hosted` (`npm run build:production`) to production, `hosted-dev` (`npm run build:dev`) to dev. |
| `readConfig(env)` | Returns `{hosted, signIn, firebase}`. Without `VITE_APP_ENV=production` it returns the local emulator settings. Otherwise it requires every public Firebase value, refuses any project not in `APPROVED_PROJECTS`, refuses a project that does not match the build mode, and refuses a sign-in domain that belongs to another project. |
| `config` | `readConfig(import.meta.env)`, evaluated once when the app loads. |

## Collaborators

[client.md](client.md) uses `config` to start Firebase and pick the sign-in method. [check-production.md](../../scripts/check-production.md) applies the same project rules before a hosted build. Tests: `config.test.ts` (approved projects, build modes kept apart, foreign sign-in domains, inherited object names).
