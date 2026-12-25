---
title: "core/apps/app.ts"
type: "reference"
outline: [2,3]
---

# `core/apps/app.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/apps/app.ts"><code>core/apps/app.ts</code></a> · <code>npm run docs:gen</code></p>

alta.app/0.1: the manifest of an app for Alta OS (docs/standards/alta-app-0.1.md, rfcs/0017). An app is a folder with this manifest (alta-app.json) and a static page (its `view`), built into the Alta OS app, listed by the server (GET /api/apps), served under /apps/&lt;app id&gt;/ and shown in a frame of Alta OS's page. The manifest is data: nothing in it is run, and it adds nothing to a closed list. Every message ends with its rule id in brackets (`(app.view)`), as the flows' do: the SDK reads it from there.

**Standards that cite this file**: [alta.app/0.1: an app for Alta OS](/reference/advanced/specs/alta-app-0.1)

## Exports

### `APP_SCHEMA` <Badge type="info" text="const" />

```ts
const APP_SCHEMA = "alta.app/0.1"
```

### `APP_ID` <Badge type="info" text="const" />

The app id: dotted, like a chart extension's (alta-chart-extensions-0.2 §3a).

```ts
const APP_ID = /^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/
```

### `NAV_ID` <Badge type="info" text="const" />

```ts
const NAV_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `MAX_NAV` <Badge type="info" text="const" />

```ts
const MAX_NAV = 8
```

### `ICON_MAX_BYTES` <Badge type="info" text="const" />

```ts
const ICON_MAX_BYTES = 16 * 1024
```

### `REGISTERS` <Badge type="info" text="const" />

```ts
const REGISTERS = ["impersonal", "familiar"] as const
```

### `AppRegister` <Badge type="info" text="type" />

```ts
type AppRegister = (typeof REGISTERS)[number];
```

### `AppText` <Badge type="info" text="interface" />

```ts
interface AppText { en: string; fr: string }
```

### `AppNav` <Badge type="info" text="interface" />

```ts
interface AppNav { id: string; label: AppText; path: string }
```

### `AppManifest` <Badge type="info" text="interface" />

```ts
interface AppManifest {
  schema: typeof APP_SCHEMA;
  id: string;
  name: AppText;
  summary: AppText;
  version: string;
  requires?: { alta: string };
  view: string;
  icon?: string;
  nav: AppNav[];
  register?: AppRegister;
  docs?: string;
}
```

### `AppEnv` <Badge type="info" text="interface" />

What the folder holds, when the caller read it: each file's size by its path relative to the folder ("view/index.html").

```ts
interface AppEnv { files?: Readonly<Record<string, number>> }
```

### `insidePath` <Badge type="info" text="const" />

A path inside the folder: relative, forward slashes, no `.` or `..` segment, no empty one.

```ts
const insidePath = (p: unknown): p is string => …
```

### `checkApp` <Badge type="info" text="function" />

The problems of an app manifest (empty: valid). With `env.files`, the files it names are checked too.

```ts
function checkApp(doc: unknown, env: AppEnv = {}): string[]
```

### `checkApps` <Badge type="info" text="function" />

The problems of the apps of one build or one server, together: each one's, and an id held twice.

```ts
function checkApps(apps: readonly { id?: unknown; where: string }[]): string[]
```
