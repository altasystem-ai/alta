# Apps for Alta OS

Each folder is an app built into the Alta OS app (rfcs/0017, docs/standards/alta-app-0.1.md): an `alta-app.json`
(`alta.app/0.1`) and the static page it names. The server lists them (`GET /api/apps`) and serves each page under
`/apps/<app id>/`; Alta OS's page shows it in a frame, next to Setup, System and Flows.

| Folder | App | Its page |
|---|---|---|
| `world/` | Alta World (`alta.world`) | `view/` links to `dist/`, the game's build (`npm run build`) |

An app built elsewhere (Alta Company) is added to the Mac app by `ALTA_APPS` (`npm run dist`), and to a server from a
checkout by `--app <folder>`.
