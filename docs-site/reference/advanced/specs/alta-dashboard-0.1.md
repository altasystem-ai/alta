---
title: "alta.dashboard/0.1: dashboards made by agents"
type: "reference"
---

# alta.dashboard/0.1: dashboards made by agents

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-dashboard-0.1.md"><code>docs/standards/alta-dashboard-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/dashboards/dashboard.ts`](/reference/advanced/core-api/dashboards-dashboard) (the manifest, `checkDashboard`, the names and ids, the limits, the policy
`DASHBOARD_CSP`), [`docs/standards/schemas/alta.dashboard.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.dashboard.schema.json); on the server [`server/dashboards/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/dashboards/store.mjs)
(listing and reading), [`server/dashboards/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/dashboards/index.mjs), the route [`server/routes/dashboards.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/dashboards.mjs), the page's path in
[`server/http.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/http.mjs); the client `packages/ui-core/src/flows/dashboards.ts`; the window `desktop/src/dashboards/`. Tests:
[`tests/dashboards.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/dashboards.test.ts). Examples: [`examples/dashboards/`](https://github.com/altasystem-ai/alta/tree/main/examples/dashboards), the demo's [`content/demo/dashboards/`](https://github.com/altasystem-ai/alta/tree/main/content/demo/dashboards). Proposals: RFC 0043
(`rfcs/0043-dashboards.md`), RFC 0069 (`rfcs/0069-a-dashboard-a-flow-writes.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A **dashboard** is a page an agent writes to show what it follows (figures, a chart, a table), and rewrites when the
figures change. The owner opens it in a page of the server. It is a file, not an app: nothing is built, and the page
is given nothing of the machine.

## 1. The two files

In a folder named `dashboards`, directly inside an agent's working folder (`work` of the verb `locate`,
[alta-runtime-0.1](alta-runtime-0.1) §3), a project's folder ([alta-spaces-0.1](alta-spaces-0.1) §9), or the own
folder of a chart instance of the space (`~/.local/share/alta/spaces/<space>/charts/<chart>/`, where the script steps
of the chart's flows keep what outlives a run):

```
dashboards/<name>.html      the page: one self-contained HTML file, 512 KB at most
dashboards/<name>.json      its manifest, 8 KB at most
<name>: ^[a-z][a-z0-9-]{0,39}$
```

```
Dashboard {
  schema: "alta.dashboard/0.1"
  title: Text                   one line, 1 to 80 characters: a string, or { en, fr }
  agent?: "<chart>/<agent>"     in a project's folder: the agent of the space that made it; in a chart instance's
                                folder: the agent of that chart it belongs to
  updatedAt?: ISO date          when its data was last written; left out: the time of the page's file
}
```

```json
{ "schema": "alta.dashboard/0.1", "title": { "en": "Orders of the week", "fr": "Commandes de la semaine" },
  "updatedAt": "2026-12-21T08:00:00Z" }
```

- An agent makes a dashboard by writing the two files with the tools it has, and updates it by writing them again.
  No tool, executor or verb exists for it.
- A script step of a flow ([alta-flow-0.1](alta-flow-0.1) §7) makes a dashboard the same way, in the folder of its
  chart's instance: a page drawn from what the flow computed, with no model in between.
- In an agent's working folder the dashboard's agent is that agent, whatever `agent` says. In a project's folder,
  `agent` is shown when it names an agent of the project's space, else left out. In a chart instance's folder, it is
  shown when it names an agent of that chart in the space.
- 48 dashboards per folder at most are listed, by name.

Rules (`checkDashboard`):

| Id | Says |
|---|---|
| `dashboard.schema` | not an object, or `schema` is not `alta.dashboard/0.1` |
| `dashboard.field` | an unknown key; `title` not one line of 1 to 80 characters nor `{ en, fr }`; `agent` not `<chart>/<agent>`; `updatedAt` not an ISO date |

`alta lint <name>.json` checks a manifest.

## 2. The page

One HTML file that needs nothing else: its style and its script inline, its images as `data:` addresses or inline
SVG. Under the policy of section 4, anything it asks of the network is refused: a font, a script or an image at an
address does not load, and a form is not sent.

The window opens the page with the language it shows as the address's fragment, `#en` or `#fr`. A page may show the
part in that language (the CSS `:target` on an element with that id) or ignore it. The system's light or dark look
reaches the page as `prefers-color-scheme`.

## 3. The list

```
GET /api/dashboards?space=<id>          200 { dashboards: DashboardRow[] }, the newest first
DashboardRow {
  id: string                    `a~<chart>~<agent>~<name>` (an agent's folder), `p~<project>~<name>` (a project's)
                                or `c~<chart>~<name>` (a chart instance's)
  space: string
  title: Text
  agent?: { chart, agent, title }
  project?: { id, title }
  updatedAt: ISO date
  bytes: number                 the page's size
  frame: string                 the path of its page, for a frame (section 4)
}
```

Read only, no capability, behind the token like every route. The server reads the working folder of each agent of
the space, the own folder of each chart that has an agent in the space, and the folder of each of its projects, each
time: the files are the list. A dashboard is listed when both
files are regular files of the folder, reached through no link, within the sizes, and the manifest passes
`checkDashboard`. A row never says a folder's path. With `--demo` the list is the example space's
([`content/demo/dashboards.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/dashboards.demo.json)).

## 4. How a page is served

```
GET /dashboards/<space>/<id>/<key>      200 text/html; charset=utf-8, or 404
```

Outside `/api`: a frame cannot send the server's token, and a dashboard's page must never hold it. `key` is an
HMAC-SHA-256 of the space and the id under a secret made when the server starts: it opens that one page, and is
worth nothing after the server stops. The exact Host check applies, as to every path. The answer's headers:

```
Content-Security-Policy: sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline';
                         style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none';
                         frame-ancestors 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cache-Control: no-store
```

- `sandbox allow-scripts`: the page runs in an origin of its own, in a frame or not. It reads no storage, cookie or
  token of the server's origin; it sends no form, opens no window, and cannot move the window that shows it.
- `default-src 'none'`: no request leaves the page. A call to a route of the server is refused by the browser, and
  would carry no token.
- A page of the server shows a dashboard only in a frame with `sandbox="allow-scripts"` (`DASHBOARD_SANDBOX`).

Anything else under `/dashboards/` answers 404: an id outside its grammar (lower-case letters, digits, `-`, `~`), a
key that is not that dashboard's, a file that is a link, too large, or whose manifest fails.
