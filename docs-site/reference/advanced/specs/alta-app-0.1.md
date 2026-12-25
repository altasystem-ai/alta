---
title: "alta.app/0.1: an app for Alta OS"
type: "reference"
---

# alta.app/0.1: an app for Alta OS

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-app-0.1.md"><code>docs/standards/alta-app-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/apps/app.ts`](/reference/advanced/core-api/apps-app) (types, `checkApp`, `checkApps`), [`server/lib/apps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/apps.mjs) (the apps of a server, the files of
`/apps/<app id>/`), [`server/routes/apps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/apps.mjs) (`GET /api/apps`), `desktop/src/apps/` (the Apps page, the frame, the
messages), [`scripts/apps-compose.mjs`](https://github.com/altasystem-ai/alta/blob/main/scripts/apps-compose.mjs) (the apps built elsewhere, into the Mac app). Tests: [`tests/apps.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/apps.test.ts),
`desktop/tests/apps.test.ts`. Proposal: RFC 0017 (`rfcs/0017-alta-os-app-and-apps.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

Alta OS has one desktop app. Its own pages are Setup, Home, Spaces, Sessions, Automations, Charts, Flows, System and
a few more. An **app for Alta OS** adds pages of its own next to them: a folder with a manifest and a static page, built
into the Alta OS app, listed by the server, served on the same origin under `/apps/<app id>/`, and shown in a frame of
Alta OS's page. An app is never a second engine: it reads the machine and acts on it through the routes of Alta OS, with the same plan cards and the same agreement.

## 1. The folder

```
<app folder>/
  alta-app.json      the manifest (§2)
  icon.svg           its icon (optional)
  view/              its page: static files, an index.html at the root, built by the app's own build
```

## 2. The manifest

| Field | Type | Rule |
|---|---|---|
| `schema` | `"alta.app/0.1"` | required (`app.schema`) |
| `id` | string | dotted, lower case, 2 to 4 words: `/^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/` (`app.id`). The same id names the app's chart extension, check types and step kinds |
| `name` | `{ en, fr }` | 1 to 40 characters each (`app.text`) |
| `summary` | `{ en, fr }` | what it is, in one sentence, 1 to 200 characters each (`app.text`) |
| `version` | string | semver `MAJOR.MINOR.PATCH` (`app.version`) |
| `requires` | `{ alta: string }` | optional: a range of versions of Alta OS, such as `>=0.1` (`app.version`) |
| `view` | string | the page's entry, a path inside the folder to an `.html` file: `view/index.html` (`app.view`) |
| `icon` | string | optional: a path inside the folder to an `.svg` file of at most 16 KB, drawn in the text's colour; absent, the app's first letter (`app.icon`) |
| `nav` | list | 1 to 8 entries, shown under Apps in the left bar while the app is open, in this order (`app.nav`) |
| `nav[].id` | string | `/^[a-z][a-z0-9-]{0,31}$/`, unique in the app |
| `nav[].label` | `{ en, fr }` | 1 to 32 characters each |
| `nav[].path` | string | the hash the entry opens in the app's page: `#` or `#<something>` |
| `register` | `"impersonal"` \| `"familiar"` | optional, default `impersonal`: how the app's own page speaks. What Alta OS shows around it stays impersonal (`app.register`) |
| `docs` | string | optional: the https address of the app's space of the docs (`app.docs`) |

No other key (`app.unknown-key`). A path inside the folder is relative, with forward slashes, and has no `.` or `..`
segment. The manifest is data: nothing in it is run, and it adds nothing to a closed list.

```json
{
  "schema": "alta.app/0.1",
  "id": "acme.notes",
  "name": { "en": "Notes", "fr": "Notes" },
  "summary": { "en": "The notes of a team and its agents.", "fr": "Les notes d'une équipe et de ses agents." },
  "version": "0.1.0",
  "view": "view/index.html",
  "icon": "icon.svg",
  "nav": [
    { "id": "all", "label": { "en": "All notes", "fr": "Toutes les notes" }, "path": "#" },
    { "id": "today", "label": { "en": "Today", "fr": "Aujourd'hui" }, "path": "#today" }
  ]
}
```

## 3. The apps of a build and of a server

- **A build** carries the folders of `apps/` in this repository and those listed in `ALTA_APPS` (`:`-separated) when
  the Mac app is built ([`scripts/apps-compose.mjs`](https://github.com/altasystem-ai/alta/blob/main/scripts/apps-compose.mjs)). An app that fails `checkApp`, or two apps with one id
  (`app.duplicate`), stop the build.
- **A server** reads the folders of its `apps/` and those given with `--app DIR` (repeatable; ignored with
  `--packaged`). An app that fails `checkApp` (its page included) is left out and said in the log; two apps with one id
  stop the start (exit 2). From a copy of the repository, `npm run app -- --app=DIR` opens the Mac app's window with
  that folder's app too.
- **Nothing is downloaded.** An app is part of the build: it is never installed from a repository, a chart or a file at
  run time.
- `alta lint` checks an `alta-app.json` with its folder; a page that is not built yet is a warning there.

## 4. How an app is served

| Path | What |
|---|---|
| `/` | Alta OS's page (`desktop/ui-dist`, or `--ui DIR`) |
| `/apps/<app id>/` | the app's `view` |
| `/apps/<app id>/<file>` | a file of the folder that holds the `view`, never outside it (403) |
| `/apps/<app id>/~icon` | the app's icon |
| `GET /api/apps` | `{ apps: [{ id, name, summary, version, nav, register, docs?, icon?, href }] }`, by English name; the token is needed, like every route |

The same checks hold for every page: the Host and Origin checks, the token on every `/api/` call, the server's
Content-Security-Policy (`frame-ancestors 'self'`: a page of the server is framed only by another page of the same
server), the gateway's signature in hosted mode. An app's page has exactly the rights of Alta OS's page.

## 5. The frame and its messages

Alta OS's **Apps** page (`#apps`) shows each app the server serves as a card that opens it, the apps still to come,
and how to add one. It shows an app's page in a frame that fills the content area:
`/apps/<app id>/?t=<token>&lang=<en|fr>&theme=<light|dark><nav path>`. Its own addresses are `#app/<app id>` and
`#app/<app id>/<nav id>`.

The two pages talk with `window.postMessage`, on the same origin only, each message `{ "alta": "app/0.1", "type", … }`:

| From | `type` | Fields | What happens |
|---|---|---|---|
| Alta OS | `theme` | `theme: "light" \| "dark"` | the app follows the system's look |
| Alta OS | `lang` | `lang: "en" \| "fr"` | the app changes its language |
| the app | `open` | `page: "setup" \| "system" \| "flows"`, `at?` | Alta OS opens one of its pages (`at`: a step, an object or a flow, as in its own addresses) |
| the app | `nav` | `id` | Alta OS marks that entry of the app as the current one |

Any other message, or one from another origin or another window, is ignored. A message never carries a secret or an
action: an action is a run of `/api/runs`, with its plan card, in whichever page asked for it.

## 6. What an app may do

1. It reads the machine through the routes of Alta OS (`/api/system`, `/api/charts`, `/api/flows`, `/api/events`…). It
   never computes the machine's state.
2. It acts through executors: plan card, agreement, a capability the owner started the server with.
3. What is its own is registered in code under its manifest's id: its chart extension (`extensions["<id>"]`), its
   check types, its step kinds, its kinds and rules in the SDK, its commands in the CLI.
4. Its server routes, when it has any, are code of the build, in the server's routes table; a file of its folder never
   adds one.
