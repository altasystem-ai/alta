---
title: "core/dashboards/dashboard.ts"
type: "reference"
outline: [2,3]
---

# `core/dashboards/dashboard.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/dashboards/dashboard.ts"><code>core/dashboards/dashboard.ts</code></a> · <code>npm run docs:gen</code></p>

Dashboards made by agents (alta.dashboard/0.1, docs/standards/alta-dashboard-0.1.md, RFC 0043). A dashboard is two files side by side in a folder `dashboards/` of an agent's working folder or of a project's folder: `<id>.html`, one self-contained page, and `<id>.json`, its manifest. The server lists them and serves each page to the owner's window under a policy that gives the page nothing of the machine (DASHBOARD_CSP): its own inline style and script, images from data: addresses, no network, no form, in an origin of its own. This module is the format, pure: the manifest and its validator, the ids, the limits, the policy. The protocol names no app.

**Standards that cite this file**: [alta.dashboard/0.1: dashboards made by agents](/reference/advanced/specs/alta-dashboard-0.1)

## Exports

### `DASHBOARD_SCHEMA` <Badge type="info" text="const" />

```ts
const DASHBOARD_SCHEMA = "alta.dashboard/0.1"
```

### `DASHBOARDS_DIR` <Badge type="info" text="const" />

The folder of an agent's working folder, or of a project's folder, that holds dashboards.

```ts
const DASHBOARDS_DIR = "dashboards"
```

### `DASHBOARD_NAME` <Badge type="info" text="const" />

The name of a dashboard in its folder: its two files are `<name>.html` and `<name>.json`.

```ts
const DASHBOARD_NAME = /^[a-z][a-z0-9-]{0,39}$/
```

### `MAX_DASHBOARD_BYTES` <Badge type="info" text="const" />

The most bytes of a dashboard's page, and of its manifest.

```ts
const MAX_DASHBOARD_BYTES = 512 * 1024
```

### `MAX_MANIFEST_BYTES` <Badge type="info" text="const" />

```ts
const MAX_MANIFEST_BYTES = 8 * 1024
```

### `MAX_DASHBOARDS` <Badge type="info" text="const" />

The most dashboards one folder lists.

```ts
const MAX_DASHBOARDS = 48
```

### `DASHBOARD_TITLE_MAX` <Badge type="info" text="const" />

```ts
const DASHBOARD_TITLE_MAX = 80
```

### `Text` <Badge type="info" text="type" />

A text of an interface: one string, or English and French.

```ts
type Text = string | { en: string; fr: string };
```

### `DashboardManifest` <Badge type="info" text="interface" />

The manifest of a dashboard (`<name>.json`).

```ts
interface DashboardManifest {
  schema: typeof DASHBOARD_SCHEMA;
  /** One line, 1 to 80 characters; in one language or in English and French. */
  title: Text;
  /**
   * In a project's folder: the agent of the space that made it, `<chart>/<agent>`. In a chart instance's folder: the
   * agent of that chart it belongs to. In an agent's own folder it is that agent, whatever is written.
   */
  agent?: string;
  /** When its data was last written (ISO 8601). Left out: the page's file time. */
  updatedAt?: string;
}
```

### `DASHBOARD_KEYS` <Badge type="info" text="const" />

```ts
const DASHBOARD_KEYS = ["schema", "title", "agent", "updatedAt"] as const
```

### `checkDashboard` <Badge type="info" text="function" />

The problems of a dashboard's manifest (empty: it is one). Rule ids `dashboard.schema`, `dashboard.field`.

```ts
function checkDashboard(input: unknown): string[]
```

### `DashboardPlace` <Badge type="info" text="type" />

Where a dashboard is: the working folder of an agent of the space, the folder of one of its projects, or the own
folder of one of its chart instances (`instance`: the chart's id), where the scripts of the chart's flows write.

```ts
type DashboardPlace = { chart: string; agent: string; name: string } | { project: string; name: string } | { instance: string; name: string };
```

### `dashboardId` <Badge type="info" text="const" />

The id a route names a dashboard by, in its space: `a~<chart>~<agent>~<name>`, `p~<project>~<name>` or `c~<chart>~<name>`.

```ts
const dashboardId = (at: DashboardPlace): string => …
```

### `placeOf` <Badge type="info" text="function" />

The place an id names, or null: nothing but lower-case letters, digits, `-` and `~` passes.

```ts
function placeOf(id: unknown): DashboardPlace | null
```

### `DASHBOARD_CSP` <Badge type="info" text="const" />

The policy a dashboard's page is served under. `sandbox allow-scripts`: the page runs in an origin of its own, so
it reads nothing of the server's (no storage, no cookie, no token) and can send no form nor move the window that
shows it. `default-src 'none'`: no request leaves the page, to the server or anywhere. Only its own inline style and
script run, and images come from data: addresses.

```ts
const DASHBOARD_CSP = "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; …
```

### `DASHBOARD_SANDBOX` <Badge type="info" text="const" />

The `sandbox` of the frame that shows a dashboard: scripts, and nothing else (no same origin, no form, no top navigation, no popup).

```ts
const DASHBOARD_SANDBOX = "allow-scripts"
```

### `DashboardRow` <Badge type="info" text="interface" />

One dashboard as `GET /api/dashboards` lists it.

```ts
interface DashboardRow {
  id: string;
  space: string;
  title: Text;
  /** The agent that made it, when it is one of the space. */
  agent?: { chart: string; agent: string; title: Text };
  /** The project whose folder holds it. */
  project?: { id: string; title: string };
  updatedAt: string;
  bytes: number;
  /** The address of its page for a frame: a path of the server that carries no right to anything else. */
  frame: string;
}
```
