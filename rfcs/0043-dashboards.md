# RFC 0043: Dashboards made by agents

| | |
|---|---|
| State | accepted |
| Format | `alta.dashboard/0.1` (new: the manifest of a dashboard); the table of routes (`/api/dashboards`, new) and one path outside it (`/dashboards/…`, a dashboard's page for a frame) |
| Issue | none (asked by the owner: an agent shows figures it follows as a page the owner opens) |
| Authors | the maintainers |

## Problem

An agent that follows figures (the orders of the week, the visits of a site, the invoices not paid) can only say
them in words, in a session or a document of the space. The owner wants to open a page and see them, drawn, as of
the last time the agent looked. An app for Alta OS (RFC 0017) is too much for that: it is built, shipped with the
server and trusted with the owner's token. What an agent can make by itself is a file.

A page written by an agent is not trusted: an agent reads the web and other people's messages, and what it writes
may carry what it read. Shown on the server's own origin, such a page could read the token the owner's page holds
and call every route.

## Proposal

### 1. A dashboard is two files

In a folder named `dashboards`, directly inside **an agent's working folder** (the `work` of the verb `locate`,
alta-runtime §3) or **a project's folder** (RFC 0029):

```
dashboards/<name>.html      the page: one self-contained HTML file, 512 KB at most
dashboards/<name>.json      its manifest, 8 KB at most
<name>: ^[a-z][a-z0-9-]{0,39}$
```

```
Dashboard {                     the manifest
  schema: "alta.dashboard/0.1"
  title: Text                   one line, 1 to 80 characters; a string, or { en, fr }
  agent?: "<chart>/<agent>"     in a project's folder: the agent of the space that made it
  updatedAt?: ISO date          when its data was last written; left out: the time of the page's file
}
```

- An agent makes a dashboard by writing the two files with the tools it already has (`fs.write` in its working
  folder; its own tools in a project's folder, where a session started in the project runs). It updates one by
  writing them again. No tool, executor or verb is added.
- In an agent's working folder, the agent of a dashboard is the folder's owner, whatever `agent` says. In a
  project's folder, `agent` is shown only when it names an agent of the space.
- A dashboard is listed when both files are regular files of the folder (no link), within the sizes, and the
  manifest passes `checkDashboard` (rules `dashboard.schema`, `dashboard.field`). Anything else is not listed.
  48 per folder at most.
- **The page**: its own inline style and script; images from `data:` addresses; nothing fetched. The window opens it
  with the language shown as the address's fragment (`#en`, `#fr`): a page may read it (the CSS `:target`) or not.

### 2. Listing

```
GET /api/dashboards?space=<id>          200 { dashboards: DashboardRow[] }, the newest first; read only, no capability
DashboardRow {
  id: string                    `a~<chart>~<agent>~<name>` or `p~<project>~<name>`
  space: string
  title: Text
  agent?: { chart, agent, title }
  project?: { id, title }
  updatedAt: ISO date
  bytes: number
  frame: string                 the path of its page, for a frame (section 3)
}
```

The server reads the working folder of each agent of the space and the folder of each of its projects. Nothing is
kept: the files are the list.

### 3. Serving a page, with nothing of the machine

A frame cannot send the server's token, and the page it shows must never hold it. So the page is not under `/api`:

```
GET /dashboards/<space>/<id>/<key>      200 text/html, or 404
key = HMAC-SHA-256(a secret of this run of the server, "dashboard" + space + id), base64url
```

`key` opens that one page and nothing else, and is worth nothing once the server stops. The answer carries:

```
Content-Security-Policy: sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline';
                         style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none';
                         frame-ancestors 'self'
X-Content-Type-Options: nosniff · Referrer-Policy: no-referrer · Cache-Control: no-store
```

- `sandbox allow-scripts`: the page runs in an origin of its own, even opened outside a frame. It reads no storage,
  cookie or token of the server's origin, sends no form, opens no window and cannot move the window that shows it.
- `default-src 'none'`: no request leaves the page, to the server or anywhere; a call to Alta's API is refused by
  the browser before it is sent, and would carry no token if it were.
- A page shows a dashboard only in a frame with `sandbox="allow-scripts"`: the same limits, said twice.

## Examples

`examples/dashboards/orders-week.json` and `.html` (a bar chart in inline SVG, no script); the three of the demo in
`content/demo/dashboards/`. Refused: a manifest with `"title": ""`, with `"agent": "ada"`, with an unknown key.

## Compatibility

New format, new route: nothing that is valid today changes. A folder named `dashboards` that holds other files (a
project's own code) is untouched: only a pair `<name>.html` and `<name>.json` whose manifest says
`alta.dashboard/0.1` is listed.

## Security and privacy

- **Nothing from a file is run by the server.** The page runs in the owner's browser, under the policy above.
- **The page cannot reach Alta**: no token, no same origin, no network. It cannot reach anything else either.
- **What a page can do**: draw what its agent wrote in it. A page can navigate its own frame away; the frame then
  shows another site, which gets nothing of the owner's but the address it was sent to. Section "Unresolved".
- **Reading**: the server reads two named files in a fixed folder of an agent's working folder or of a registered
  project, never through a link, with a size cap. A path a request names is only ever an id of a closed grammar
  (lower-case letters, digits, `-`, `~`).
- **No path leaves**: a row says a project's id and title, never its folder.

## Alternatives considered

- **`srcdoc` in a sandboxed frame.** The frame inherits the owner's page's policy, which forbids inline script; and
  the page's bytes would pass through the owner's page.
- **The token in the frame's address.** The page could read its own address: the token would be the page's.
- **A tool `dashboard.write` of Alta's server.** A new entry in a closed list for what `fs.write` does.
- **A dashboard as data the window draws** (a list of figures and series). Every chart an agent wants would wait
  for the window to know it.
- **A space's own folder** (`~/.local/share/alta/spaces/<space>/dashboards`). An agent's file tools stay inside its
  working folder (alta-runtime §6): it could not write there without a new tool.

## Unresolved questions

- A page can send what it holds to another site by navigating its own frame. It holds only what its agent wrote in
  it, and the agent could have sent that itself; a frame policy that forbids navigation is not available in every
  browser.
- Refreshing: an agent rewrites the files when it wants (a flow on a schedule does it); the window reads the list
  again every minute. A manifest field that says how often is left out until something reads it.
- Pinning a dashboard to another page is left to that page.

## Implementation

- **Core**: `core/dashboards/dashboard.ts` (`checkDashboard`, `dashboardId`, `placeOf`, `DASHBOARD_CSP`).
- **SDK, JSON schema**: the kind `dashboard` (`alta lint` checks a manifest), `alta.dashboard.schema.json`, the rules
  `dashboard.schema` and `dashboard.field`.
- **Server**: `server/dashboards/` (the store), `server/routes/dashboards.mjs`, `server/http.mjs` (`/dashboards/…`).
- **Docs**: `docs/standards/alta-dashboard-0.1.md`, `runs-routes-checks.md`, the guide "An agent that makes a
  dashboard" in English and French.
- **Tests**: `tests/dashboards.test.ts`; the demo's `content/demo/dashboards.demo.json`.

## Changes

- First draft.
