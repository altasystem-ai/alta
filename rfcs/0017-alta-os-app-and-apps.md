# RFC 0017: One desktop app, Alta OS; Alta World and Alta Company are apps on it (`alta.app/0.1`)

| | |
|---|---|
| State | draft |
| Format | new `alta.app/0.1` (the manifest of an app), new route `GET /api/apps`, new static paths `/apps/<app id>/`, the server's `/` (the Alta OS page), the layers (`scripts/layers.mjs`), the packaging (one Mac app). Breaking: the Alta World Mac app and the Alta Company Mac app are removed |
| Issue | none (asked by the owner on 2026-12-11) |
| Authors | the maintainers |

## Problem

Alta OS is the engine that installs, proves and repairs what runs on a machine. It has a server, a CLI, a standard and
a UI kit (`@altasystem/ui`), but no app of its own. Two apps are built on it, and each one carries the engine as if it
were its own:

- **Alta World** (this repository) is a game. Its Mac app (`shell/`, `electron-builder.yml`, `ai.altasystem.world`)
  embeds the engine, copies it to `~/alta_system/alta-os` on first start, starts the server, and is today the only way
  to install Alta OS from a DMG.
- **Alta Company** (`altasystem-ai/company`, branch `onboarding`) is a Mac app too (`ai.altasystem.company`). Its
  shell is a copy of World's, it stages exactly the folders World's `electron-builder.yml` packs, copies the engine to
  the same `~/alta_system/alta-os`, and starts its own server. Its three screens that work (Setup, System, Flows) are
  the elements of `@altasystem/ui` (`<alta-journey>`, `<alta-system-list>`, `<alta-flow-*>`) over the routes of
  Alta OS. Its own modules (Employees, Tasks, Knowledge, Calendar, Notes) are greyed out and empty.

What this costs:

1. **Two installers of one engine.** Both apps install the same engine into the same folder and start a server each;
   on one machine they race for `~/alta_system/alta-os`, the handshake file (`alta-server-0.1`) and the guard job.
2. **The screens of the engine are an app's.** Setup, System and Flows are what any owner of Alta OS needs; today
   they exist only inside the Company app, and a person who wants them installs "a company".
3. **No notion of an app.** RFCs 0007, 0008 and 0009 let an app register a chart extension, check types and step
   kinds under a dotted id (`alta.world`), but nothing says what an app is as a whole: its name, its screens, where it
   is served, what it may read, what it adds to a build. The server serves one page (`dist/`, the game, or `--ui DIR`):
   two apps cannot live on one server.
4. **The install belongs to the game.** The journey that installs the engine is World's format
   (`core/onboarding`, `alta.onboarding`, layer `apps`), which the Company app reuses with `only` and its own titles
   and hints. The server renders the install plan as quests (`server/game.mjs`, the layer debt of
   `tests/layers.test.ts`).
5. **Three names for one product.** A person installs "Alta World" or "Alta Company" and gets Alta OS without seeing
   it; the docs (`docs-site`) describe an engine no app is named after.

## Proposal

### 1. What changes, in one paragraph

Alta OS gets its own desktop app, in this repository, and it is the only one: one window, one server, one copy of
the engine, one DMG (`Alta OS-<version>-arm64.dmg`, `ai.altasystem.os`). Its own pages are the screens every owner
needs: **Setup**, **System**, **Flows** (later: Charts, Settings). Alta World and Alta Company stop being Mac apps.
They become **apps for Alta OS**: a folder with a manifest (`alta-app.json`, `alta.app/0.1`) and a static page, built
into the Alta OS app, listed by the server (`GET /api/apps`), served on the same origin under `/apps/<app id>/`, and
shown in the window next to the pages of Alta OS. An app reads the machine through the routes of Alta OS, acts on it
through executors and plan cards, and registers in code what is its own (extensions, check types, step kinds) under
the id of its manifest.

### 2. Names

| Name | What it is |
|---|---|
| **Alta OS** | the engine, its server, its CLI and its desktop app. What a person installs |
| **an app** (for Alta OS) | a manifest and a page shown in the Alta OS app; it adds screens, never a second engine |
| **Alta World** | an app: the game, the same machine drawn as a world (id `alta.world`) |
| **Alta Company** | an app: the workspace of a team and its agents (id `alta.company`) |
| **Agent Charts** | the open format; unchanged |

"Plugin" is not used: an app is not code loaded into the engine. "Space" stays the word of the docs (one space per
app).

### 3. The Alta OS desktop app

- **Where:** `desktop/` in this repository (Electron shell, React page, Vite). It replaces `shell/`, the root
  `electron-builder.yml` and the Company repository's `app/shell`, `app/electron-builder.yml` and its staging.
- **Shell:** the rules of today's shell, unchanged: the server is a child on a free port (`--port 0`), its address
  comes over IPC (`server-ready`), sandbox and context isolation, no Node in the page, every permission refused but the
  microphone for the page's own origin, navigation locked to the origin, a link opens in the browser (https only), the
  process group stopped on quit, the window steps aside for macOS's password dialog. Logs in
  `~/Library/Logs/Alta OS`. It starts the server with `--allow-ask --allow-setup --allow-install --allow-flows`
  (`desktop/shell/capabilities.cjs`, the list of today's `shell/capabilities.cjs` plus `flows`); each action still
  shows its card and waits for the owner.
- **Page:** served by the server at `/`. A left bar: the pages of Alta OS, then one group per app of `GET /api/apps`
  (its name, then its `nav` entries). The words are Alta OS's: English and French, the `impersonal` register, neutral
  words.
- **Addresses:** `#setup`, `#system`, `#flows…` for the pages of Alta OS (as in today's Company app), and
  `#app/<app id>[/<nav id>]` for an app. The first page is Setup.
- **The engine it carries:** the folders the packaged app embeds (`server/`, `core/**/*.ts`, `content/`, `runtimes/`,
  `engine/`, `modules/`, `agents/`, `runners/`, the apps), copied to `~/alta_system/alta-os` on first start as today
  (`server/lib/alta-os.mjs`).

### 4. An app: its folder and its manifest (`alta.app/0.1`)

An app is a folder:

```
<app folder>/
  alta-app.json      the manifest (below)
  icon.svg           its icon (optional)
  view/              its page: static files, an index.html at the root (built by the app's own build)
```

The manifest:

```
{
  "schema": "alta.app/0.1",
  "id": string,                     the app id, dotted like an extension's (alta-chart-0.1 §3a):
                                    /^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/
  "name": { "en": string, "fr": string },          1 to 40 characters each
  "summary": { "en": string, "fr": string },       1 to 200 characters each: what it is, in one sentence
  "version": string,                semver of the app
  "requires": { "alta": string }?,  a semver range of Alta OS; absent: any
  "view": string,                   the page's entry, a path inside the folder: "view/index.html"
  "icon": string?,                  an SVG inside the folder ("icon.svg"), at most 16 KB, shown before the app's
                                    name; absent: the app's first letter
  "nav": [                          1 to 8 entries, shown under the app's name in the left bar, in this order
    {
      "id": string,                 /^[a-z][a-z0-9-]{0,31}$/, unique in the app
      "label": { "en": string, "fr": string },   1 to 32 characters each
      "path": string                where the entry opens the page: a hash, "#" or "#<something>"
    }
  ],
  "register": "impersonal" | "familiar"?,
                                    how the app's own page speaks; default "impersonal". "familiar" (French
                                    "tu") is allowed for a game; what Alta OS shows around the app stays impersonal
  "docs": string?                   the https address of the app's space of the docs
}
```

No other key (`app.unknown-key`). Every text exists in English and in French. The manifest is data: nothing in it is
run, and it adds nothing to a closed list.

### 5. Where the apps of a build come from

- **Built in.** The apps of a build are the folders the packaged app carries under `apps/<app id>/`. The build
  composes them: the apps of this repository (`apps/`), and the folders listed in `ALTA_APPS` (`:`-separated, each an
  app folder built elsewhere, the Company repository's for instance). Two apps with one id stop the build.
- **On the server:** the server reads the apps of its own `apps/` folder when it starts, and the folders given with
  `--app DIR` (repeatable; development and tests). A manifest that fails `checkApp` is left out and said in the log;
  two apps with one id stop the start (exit 2), as a malformed runtime profile does.
- **Nothing is downloaded.** In `0.1`, an app is never installed from a repository, a chart or a file at run time. An
  app is part of the build, as an executor is. (A store of apps is an open question, §13.)

### 6. How an app is served

| Path | What |
|---|---|
| `/` | the Alta OS page (`desktop/ui-dist`, or `--ui DIR`) |
| `/apps/<app id>/…` | the static files of the folder that holds that app's `view`; `/apps/<app id>/` is its `view` entry |
| `/apps/<app id>/~icon` | the app's icon |
| `/api/…` | the routes of Alta OS, unchanged, for every page |
| `GET /api/apps` | the apps of this server (below) |

- Same origin, same checks: the Host and Origin checks, the token on every `/api/` call, the CSP of the server, the
  gateway's signature in hosted mode. The CSP's `frame-ancestors` becomes `'self'` (it was `'none'`): a page of the
  server may be framed by another page of the same server, never by another site. An app's page gets no route, header or right the Alta OS page does not have.
- A file outside the app's `view/` folder is never served (`403`), as for `/`.
- `GET /api/apps` answers, in the order of the left bar (by `name.en`):

  ```
  { "apps": [ { "id", "name", "summary", "version", "nav", "register", "docs"?, "href": "/apps/<id>/" } ] }
  ```

  It reads no secret and changes nothing; it needs the token like every route.

### 7. How an app is shown in the window

- The Alta OS page shows an app's page in a frame that fills the content area:
  `<iframe src="/apps/<id>/?t=<token>&lang=<en|fr>&theme=<light|dark><path>">`, where `<path>` is the `nav` entry's
  hash. The token travels as it does for `/` today (in the address once, then kept for the tab, never in a log).
- **Messages between the two pages**, `window.postMessage` on the same origin only, each `{ "alta": "app/0.1", … }`:

  | From | `type` | Fields | What happens |
  |---|---|---|---|
  | Alta OS → app | `theme` | `theme: "light" \| "dark"` | the app follows the system's look |
  | Alta OS → app | `lang` | `lang: "en" \| "fr"` | the app changes its language |
  | app → Alta OS | `open` | `page: "setup" \| "system" \| "flows"`, `at?: string` | Alta OS opens one of its pages (`at`: a step, an object or a flow, as in its addresses) |
  | app → Alta OS | `nav` | `id: string` | Alta OS marks that entry of the app as the current one |

  Any other message, or one from another origin, is ignored. A message never carries a secret or an action: an
  action is a run of `/api/runs`, with its plan card, in whichever page asked for it.
- The app keeps its own navigation in its hash; Alta OS reads it only to mark the current entry.

### 8. What an app may do

The rules of `AGENTS.md` apply to an app as to the engine; this RFC only names them for an app:

1. **It reads the machine through Alta OS:** `GET /api/system` (`alta.system/1`), `/api/charts`, `/api/flows`,
   `/api/events`… It never computes the machine's state.
2. **It acts through executors.** A change to the machine is a run (`/api/runs`): plan card, agreement, a capability
   the owner started the server with.
3. **What is its own is registered in code, under its manifest's id:** its chart extension (`extensions["<id>"]`,
   RFC 0007), its check types (RFC 0008), its step kinds (RFC 0009), its kinds and rules in the SDK, its commands in
   the CLI (`registerGroup`). The id of the manifest and the `app` of these registrations are the same string; a
   registration under an id no app of the build has is refused by `alta lint --repo` (`app.registered-unknown`).
4. **Its server routes are code of the build.** An app that needs routes of its own (World's `/api/game`,
   `/api/save`, `/api/world`, `/api/missions`, `/api/universes`, `/api/forge`) declares them in the server's routes
   table under its id (`{ file, paths, app: "<id>" }`), never from a file of its folder. In `0.1` the table stays in
   `server/routes/index.mjs`; an app with no route of its own (Company today) needs nothing there.
5. **Its data:** what an app keeps on the machine lives under `~/.local/share/alta/apps/<id>/`, written by its routes
   only. The save of World (`/api/save`) moves there. An app never writes into another app's folder or the engine's.

### 9. The install is Alta OS's

- **Setup is a page of Alta OS**: the install of the chart `alta-os` (RFC 0003), drawn by `<alta-journey>` with the
  words of Alta OS. Its file (today Company's `app/onboarding/journey.json`, `alta.onboarding/0.3` with `only`, and
  `title`/`hint` per step) moves to `desktop/setup/journey.json`.
- **The format moves down:** what Setup needs of `alta.onboarding` (the selectors of RFC 0003 §6, `only`, the titles
  and hints of a step) becomes the engine's, in `core/setup/` (layer `engine`), with its own page
  (`docs/standards/alta-setup-0.1.md`) and schema `alta.setup/0.1`. The narrator, the beats, the cinematics and the
  quests stay World's (`core/onboarding`, layer `apps`). This move is its own change (§12, step 3); until it lands the
  Setup page keeps reading `alta.onboarding/0.3`.
- **World draws the same install** as quests: its campaign renders the steps of the same plan, through `from` (RFC
  0003 §4). An owner who installed from the Setup page opens World and finds those quests done, proven by the same
  document. The layer debt of `server/game.mjs` (`chartToQuests`, `fromQuests`) moves with World's routes (§8.4).

### 10. Layers

| Layer | Folders, after this RFC |
|---|---|
| protocol | unchanged |
| engine | unchanged, plus `core/apps` (the manifest's validator) and, with step 3, `core/setup` |
| apps | World's folders (unchanged), plus `apps/` |

`desktop/` is the page and shell of Alta OS. It knows the apps only through `GET /api/apps` and never imports an
app's page. Until step 3 its Setup page still reads World's onboarding format (and its demo World's quests), so
`desktop/` is not placed in a layer, as the shell was not; once Setup's format is the engine's, `desktop/src` is placed
in the engine layer and `tests/layers.test.ts` holds it there.

### 11. Docs

- `docs-site` (the protocol and the engine) gets the Alta OS app: install, Setup, System, Flows, and the page
  "Apps for Alta OS" with this format (`docs/standards/alta-app-0.1.md`). It still names no app
  (`tests/docs-no-game.test.ts`).
- `docs-world` and `docs-company` stay each app's space. Their install pages say: install Alta OS, then open World (or
  Company) in its left bar.
- `README.md`: Alta OS is the app; the table of layers names the apps as apps for Alta OS. `WORLD.md`: World is an app
  for Alta OS; `./play.sh --demo` opens `/apps/alta.world/`.

### 12. Steps

1. **This RFC** (`rfcs/0017-…`).
2. **The Alta OS app and the apps' format:** `desktop/` (from Company's `app/`), `core/apps/app.ts` (`checkApp`), the
   SDK kind `app` and its rules, `alta lint` on `alta-app.json`, `GET /api/apps` and `/apps/<id>/` in the server,
   World's manifest (`apps/world/alta-app.json`, its page `dist/` staged as its `view/`), one DMG; `shell/`, the root
   `electron-builder.yml` and World's DMG removed.
3. **Setup moves down:** `core/setup` and `alta.setup/0.1` (§9).
4. **World's routes and save under its id** (§8.4, §8.5), and the layer debt of `server/game.mjs` removed.
5. **Company as an app:** the Company repository keeps `modules/`, `sources/`, `companion/`, and an app folder
   (`alta-app.json` and the page of its modules, built with `@altasystem/ui`); its `app/shell`, `app/electron-builder.yml`,
   staging and DMG are removed. The Alta OS build takes it through `ALTA_APPS`.
6. **Hosted:** the gateway serves the same paths; a hosted landing that opened the game opens `/apps/alta.world/`
   (alta-cloud).

## Rules

| Rule | Level | Says | Fix |
|---|---|---|---|
| `app.schema` | error | the manifest's `schema` is not `alta.app/0.1` | set `"schema": "alta.app/0.1"` |
| `app.unknown-key` | error | a key the format does not have | remove it |
| `app.id` | error | the id is not dotted (`alta.world`) | use a dotted, lower-case id |
| `app.text` | error | a `name`, `summary` or `label` without both `en` and `fr`, empty or too long | give both languages, within the length |
| `app.version` | error | `version` is not semver, or `requires.alta` not a semver range | `1.2.3`, `>=0.1` |
| `app.view` | error | `view` is not a path inside the folder ending in `.html`, or (when the folder is known) the file is missing | build the page, point `view` at its `index.html` |
| `app.nav` | error | no entry, more than 8, an id twice, a bad id, or a `path` that is not a hash | 1 to 8 entries with unique ids and `#…` paths |
| `app.icon` | error | `icon` is not an `.svg` path inside the folder, or (when the folder is known) it is missing or over 16 KB | point it at a small SVG of the folder |
| `app.register` | error | `register` is not `impersonal` or `familiar` | one of the two |
| `app.docs` | error | `docs` is not an https address | an https address |
| `app.duplicate` | error | two apps of one build (or one server) with the same id | give each app its own id |
| `app.registered-unknown` | error | `alta lint --repo`: an extension, check type, step kind or route registered under an id no app of the build has (with step 4) | add the app's manifest, or register under its id |

## Compatibility

Breaking, on purpose, while nothing is released: no compatibility reading, no alias, no migration.

- The Alta World DMG and the Alta Company DMG are no longer built. A Mac that has one deletes it and installs Alta OS;
  the engine's folder (`~/alta_system/alta-os`), the machine's document and the release records are the same files.
- The server's `/` is the Alta OS page, not the game. A link or test that opened the game at `/` opens
  `/apps/alta.world/`.
- The Company app's `#setup`, `#system` and `#flows` addresses are the same in Alta OS.
- `alta.onboarding/0.3` keeps working for World; Company's journey file is moved, not changed (§9).

## Security and privacy

- **No new code path from a file.** A manifest is data; an app's page is static files served like `/`. An app's
  routes are code of the build, as before. Nothing downloaded becomes an app.
- **One origin, one token.** An app's page has exactly the rights of the Alta OS page: an action still needs a run,
  its card and the owner's agreement, and a capability the server was started with. An app adds no capability.
- **The frame:** same origin, so a malicious app could do what the Alta OS page does. This is why every app is built
  in and first-party in `0.1`; a third-party app (§13) would need its own origin and a narrower token first.
- **Messages:** same origin only, a closed list of four types, no secret, no action.
- **Secrets:** unchanged. A secret typed in an app's page goes to the owner's server, then to the program, never back.

## How it is shown

- **The DMG and the window:** "Alta OS". The left bar: "Setup" / « Installation », "System" / « Système », "Flows" /
  « Flows », then each app's name and its entries ("Alta World": "World" / « Monde » ; "Alta Company": "Employees" /
  « Employés », …).
- **An app's page** speaks with its own `register`; everything around it (the bar, Setup, System, Flows, the plan
  cards) stays impersonal.
- **`alta lint`** on an `alta-app.json` prints the rules above with their fix and the errors page anchor.

## Alternatives

- **Keep three products, each with its own Mac app.** The state today: two installers of one engine, the engine's
  screens inside a company app, a third app to come for each new idea.
- **Company is the app, Alta OS stays an engine without a face.** The person still installs "a company" to get the
  engine's screens, and World stays a second installer.
- **Apps as code loaded into the Alta OS page** (a module the page imports at run time). One page, but an app's code
  runs with the shell's page and its errors break Alta OS; a static page in a frame keeps each app apart, and the
  apps already build their own pages (World's `dist/`, Company's React page).
- **Each app on its own origin (another port).** Stronger isolation, but a second token, Host and Origin lists, CSP
  and hosted routing for each app; worth it only for third-party apps (§13).
- **An app as a chart of kind `app`.** Charts install things on the machine; an app is part of the Alta OS build. It
  may become one when apps can be installed (§13).

## Implementation and examples

- `core/apps/app.ts`: types, `checkApp(doc, { files? })`, the rule ids; `tests/apps.test.ts`.
- `packages/sdk`: the kind `app` (`alta.app/0.1`), its rules in `rules.ts` (space `protocol`), the JSON schema
  `alta.app.schema.json`, the generated reference.
- `tools/cli`: `alta lint` reads `alta-app.json` with its folder (a page not built yet is a warning there, an error
  for the server and the build); `alta lint --repo` covers `apps/`. `app.registered-unknown` comes with step 4, when
  World's routes carry its id.
- `server/lib/apps.mjs` (reads and checks the apps, `--app DIR`), `server/routes/apps.mjs` (`GET /api/apps`),
  `server/http.mjs` (the static files of `/apps/<id>/`).
- `desktop/`: the shell, the page (Setup, System, Flows, the apps' frames and messages), the build and the DMG.
- `apps/world/alta-app.json`: World's manifest. Example: `examples/app/hello/` (a manifest and a one-file page that
  reads `GET /api/system` and sends `open`).
- `docs/standards/alta-app-0.1.md`, listed in `docs/standards/README.md`.

## Open questions

- **A store of apps.** Installing an app from a repository (signed like a chart, `alta.index`), with its own origin
  and a token narrowed to the routes it declares.
- **Tools an app gives to agents** (`tasks.create`, `knowledge.search` for Company): an MCP server per app, through
  the chart MCP servers of RFC 0016, or routes the engine exposes to agents. To decide with Company's first module.
- **A team, not a machine.** Alta OS is one machine; Company is a team (several people and machines, shared data,
  sign-in). The hosted side of Company (alta-cloud) is outside this RFC; the app on each machine is what this RFC
  covers.
- **Windows and Linux.** The app is macOS first, like Alta OS.

## Changes during comment

- 2026-12-11, with the implementation: the first page is Setup (no switch to System yet); `desktop/` stays unplaced
  in the layers until step 3; the icon is served at `/apps/<app id>/~icon`; `frame-ancestors 'self'`; a page not
  built yet is a warning for `alta lint`; `app.registered-unknown` waits for step 4.
