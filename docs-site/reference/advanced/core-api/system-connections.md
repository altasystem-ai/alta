---
title: "core/system/connections.ts"
type: "reference"
outline: [2,3]
---

# `core/system/connections.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/connections.ts"><code>core/system/connections.ts</code></a> · <code>npm run docs:gen</code></p>

The connections of a machine and its first setup, in alta.system/1 (docs/standards/alta-system-1.md §3b and §3c, RFC 0031 §4 and §5). Pure: the shapes, the closed lists, the rows the server builds from the release records, the spaces file and the catalog (`connectionRows`), the setup's state (`setupState`), the connection a todo is about (`todoConnection`) and the problems of both (`connectionsProblems`, `setupProblems`, called by `systemProblems`). A page reads these rows; it never computes what is connected.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `CONNECTION_STATUSES` <Badge type="info" text="const" />

Where a connection stands: in use on this machine, offered here, or announced.

```ts
const CONNECTION_STATUSES = ["connected", "available", "soon"] as const
```

### `ConnectionStatus` <Badge type="info" text="type" />

```ts
type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];
```

### `CONNECTION_WAITS` <Badge type="info" text="const" />

What a person still does before a channel is in use: the bot answers its service, nobody is paired on it yet.

```ts
const CONNECTION_WAITS = ["pairing"] as const
```

### `ConnectionWait` <Badge type="info" text="type" />

```ts
type ConnectionWait = (typeof CONNECTION_WAITS)[number];
```

### `CONNECTION_FROM` <Badge type="info" text="const" />

Who set a connection up when it is not a chart: the owner by hand, or the first setup (the system chart).

```ts
const CONNECTION_FROM = ["owner", "setup"] as const
```

### `CONNECTION_ID` <Badge type="info" text="const" />

A connection's id: `provider/<provider id>` (a provider of the table), `chart/<chart id>` (a connector chart; in a
space, `chart/<chart id>@<space>`) or `sites/<space>` (the sites a space's browser is signed in to).

```ts
const CONNECTION_ID = /^(?:provider\/[a-z][a-z0-9-]{0,31}|chart\/[a-z][a-z0-9-]{1,40}(?:@[a-z][a-z0-9-]{1,31})?|sites\/[a-z][a-z0-9-]{1,31})$/
```

### `INSTANCE_REF` <Badge type="info" text="const" />

An instance a connection is used by: `<space or machine>/<chart>`, or `<space>/<chart>@<project>`.

```ts
const INSTANCE_REF = /^[a-z][a-z0-9-]{1,31}\/[a-z][a-z0-9-]{1,40}(?:@[a-z][a-z0-9-]{1,31})?$/
```

### `DETAIL_MAX` <Badge type="info" text="const" />

```ts
const DETAIL_MAX = 160
```

### `SystemConnection` <Badge type="info" text="interface" />

```ts
interface SystemConnection {
  id: string;
  kind: ConnectionKind;
  /** A provider of the table (`provider/<id>`). */
  provider?: string;
  /** A connector chart (`chart/<id>`). */
  chart?: string;
  title: Text;
  /** What it can be used for, and what it is used for on this machine (`uses` within `can`). */
  directions: { can: Direction[]; uses: Direction[] };
  status: ConnectionStatus;
  /** A channel whose bot answers and that waits for a person (CONNECTION_WAITS). Never with a health that is healthy. */
  waits?: ConnectionWait;
  /** Connected only: the worst health of what it serves (its connection objects, or the connector's release). */
  health?: Health;
  reason?: string;
  /** Connected only: who set it up: `owner`, `setup`, or the id of the chart that brought it. */
  from?: string;
  /** The instances that use it: bound to the provider, or requiring the connector. Empty when none. */
  usedBy: string[];
  /** The space it belongs to: a connector installed in a space, a space's sites. */
  space?: string;
  /** One sentence of the server about it: never a secret, a token, an address or a destination. */
  detail?: Text;
  /** Connected only: the sign-ins that keep it, their state and how to sign in again (RFC 0038 §3, core/system/signins.ts). */
  signins?: ConnectionSignin[];
  /** An account's logins, in their order of use (RFC 0039 §1, core/system/accounts.ts). */
  accounts?: Account[];
}
```

### `SystemSetup` <Badge type="info" text="interface" />

The first setup of the machine (the first install of its system chart).

```ts
interface SystemSetup { done: boolean; at?: string; steps: number; left: number; /** Its lines in the background still go on. */ behind?: true }
```

### `instanceRef` <Badge type="info" text="const" />

An instance's reference, as `usedBy` lists it.

```ts
const instanceRef = (r: { space: string; chart: string; project?: string }) => …
```

### `providerConnectionId` <Badge type="info" text="const" />

The id of a provider's connection, a connector chart's (in a space: `@<space>`), a space's sites.

```ts
const providerConnectionId = (p: string) => …
```

### `chartConnectionId` <Badge type="info" text="const" />

```ts
const chartConnectionId = (chart: string, space?: string) => …
```

### `sitesConnectionId` <Badge type="info" text="const" />

```ts
const sitesConnectionId = (space: string) => …
```

### `providerDetail` <Badge type="info" text="function" />

The server's sentence about a provider: only one that runs on the machine has one (nothing leaves it).

```ts
function providerDetail(p: Provider): Text | undefined
```

### `ConnRelease` <Badge type="info" text="interface" />

A release as `connectionRows` reads it. `needs`: the health of each of its connection objects, by need id.

```ts
interface ConnRelease {
  chart: string; space: string; project?: string;
  /** Its chart is the system chart (kind `system`): what it binds was set by the first setup. */
  system?: boolean;
  title?: Text; summary?: Text;
  connects?: Connects;
  /** The ids of its `requires.charts` that hold for its values (`requiredCharts`). */
  requires?: string[];
  /** need id → provider id (its record's bindings; `none` and unknown ids are skipped). */
  bindings?: Record<string, string>;
  health: Health; reason?: string;
  needs?: Record<string, { health: Health; reason?: string }>;
}
```

### `ConnInput` <Badge type="info" text="interface" />

```ts
interface ConnInput {
  releases: readonly ConnRelease[];
  /** The catalog's connector charts (installed or not). */
  catalog: readonly { id: string; title: Text; summary?: Text; connects: Connects; soon?: boolean }[];
  /** The spaces file's spaces: their default providers, how many sites their browser keeps. */
  spaces: readonly { id: string; bindings?: Partial<Record<NeedKind, string>>; sites?: number }[];
  /** Can this machine take this provider (`hostCarries`, not opt-in unless turned on)? Absent: every provider. */
  carries?: (p: Provider) => boolean;
  /** Is this account's sign-in in place on the machine, or this channel's account held by it (its proof as last read, RFC 0038 §5)? Absent: none is. */
  signedIn?: (providerId: string) => boolean;
  /** Does this channel's bot answer while nobody is paired on it yet, as last read (`channelToPair`)? Absent: none does. */
  toPair?: (providerId: string) => boolean;
  /** The health of a channel the machine holds and no chart is bound to (its proof, which the system chart carries). Absent: none is said. */
  held?: (providerId: string) => { health: Health; reason?: string } | undefined;
  /** An account's logins in their order (RFC 0039 §1, `accountsOf`). Absent: the runtime keeps none of this AI's; empty: none yet. */
  accounts?: (providerId: string) => Account[] | undefined;
}
```

### `connectionRows` <Badge type="info" text="function" />

The document's `connections` (RFC 0031 §4), one row per known connection, channels then sources then accounts then
the parts of the machine, the
connected first, then the available, then those to come; providers in the table's order, charts by id:
- a provider of the table bound by a release: `connected`, used by the
  instances bound to it, set up by `setup` when the system chart binds it, else by the `owner` when a space's
  `bindings` name it, else by the first chart bound to it; its health the worst of the connection
  objects bound to it;
- an account bound by none whose sign-in is in place (`signedIn`), or a channel bound by none whose account the
  machine holds: `connected`, set up by the `owner`, used by none; a channel's health is its proof's (`held`);
- a channel whose bot answers with nobody paired on it yet says what it `waits` for, bound or not;
- a provider of the table bound by none: `available`, when this machine can take it (`carries`): an account to
  connect, a part of the machine to use (Settings › This Mac);
- a provider that is the absence of a service (`none`) is never listed; one bound beside a provider of the same sign-in
  (Voyage AI ranks what it indexes) is said by that one's row;
- a provider a connector chart puts on the machine (its row's `chart`) is that chart's row, never one of its own;
- a connector chart installed (a release whose chart says `connects`): `connected`, one row per instance, its health
  the release's, used by the instances that require it or are bound to a provider it puts on the machine (in its
  space, or anywhere for one of the machine scope),
  set up by the first of them (`setup` for the system chart), else by the `owner`;
- a connector chart of the catalog with no release: `available`, or `soon` when announced;
- the sites a space's browser is signed in to: a `source` that reads, `connected`, set up by the `owner`, used by the
  space's instances bound to a browser.

```ts
function connectionRows(input: ConnInput): SystemConnection[]
```

### `todoConnection` <Badge type="info" text="function" />

The connection a todo is about (RFC 0031 §4), or undefined: the connector's own row for a todo of a connector chart;
else the provider of a sign-in step of the table (`signin-need-telegram`), or of the need a `need-<id>` or
`part-bind-need-<id>` step names (its release's binding). Only an id of `rows`.

```ts
function todoConnection(todo: { chart: string; space: string; step: string }, release: { connects?: Connects; bindings?: Record<string, string> } | undefined, rows: readonly { id: string }[]): string | undefined
```

### `setupState` <Badge type="info" text="function" />

The first setup (RFC 0031 §5): `steps` the parts of the system chart's install (its own `parts` whose `when` holds),
`left` those whose condition in its release record is not `Ready` (all of them with no release). `done` once every
part was `Ready` at once and the setup screen waits for no other line of its install (`going`: the automations, the
voice), kept from then on (`doneAt`: when the server first saw it, kept in its state); `at` that moment.

```ts
function setupState({ parts, doneAt, going = false, now }: { parts: readonly { ready: boolean }[]; doneAt?: string; going?: boolean; now: string }): SystemSetup
```

### `ConnProblem` <Badge type="info" text="interface" />

```ts
interface ConnProblem { rule: "system.connection" | "system.setup" | "system.key" | "system.status"; field: string; msg: string }
```

### `connectionsProblems` <Badge type="info" text="function" />

The problems of the document's `connections` (rule `system.connection`; `system.key` for an unknown key,
`system.status` for a closed list). `spaces`: the document's space ids; `instances`: its releases' references;
`healths`, `reasons`: the closed lists of the document.

```ts
function connectionsProblems(list: unknown, ctx: { spaces: ReadonlySet<string>; instances: ReadonlySet<string>; healths: readonly string[]; reasons: readonly string[] }): ConnProblem[]
```

### `setupProblems` <Badge type="info" text="function" />

The problems of the document's `setup` (rule `system.setup`).

```ts
function setupProblems(s: unknown): ConnProblem[]
```
