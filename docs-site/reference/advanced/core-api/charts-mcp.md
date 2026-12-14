---
title: "core/charts/mcp.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/mcp.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/mcp.ts"><code>core/charts/mcp.ts</code></a> · <code>npm run docs:gen</code></p>

The MCP servers of a chart (docs/standards/alta-chart-0.1.md §10a): what a chart gives its agents as tools `mcp.<server>.<tool>` (alta-runtime §6), installed like any part. A chart never ships the server's code and never names a program to run: it names a package pinned on a public registry (npm, PyPI), an online address, or (Alta's own charts only) one of Alta's own servers. Each server becomes one generated part `mcp-<server>` (executor `mcp.add`, proof `mcp { server }`, undo by the runtime), so it is planned, agreed to, proven, repaired and removed the way every part is. What the owner must give (a key, a token) is a secret of the server, typed in the step's page and handed to the runtime's own secret store, never a value of the chart. Pure: no disk, no network.

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1)

## Exports

### `MCP_SERVER` <Badge type="info" text="const" />

A server's name: the `<server>` of `mcp.<server>.<tool>`, and the part id `mcp-<server>` (32 characters at most).

```ts
const MCP_SERVER = /^[a-z][a-z0-9-]{0,27}$/
```

### `MCP_TOOL_NAME` <Badge type="info" text="const" />

A tool's name as the server gives it (the `<tool>` of `mcp.<server>.<tool>`).

```ts
const MCP_TOOL_NAME = /^[a-z0-9][a-z0-9_-]*$/
```

### `ALTA_MCP` <Badge type="info" text="const" />

Alta's own MCP servers (closed, origin `alta` only): `events` is `alta-event mcp` (alta-event-0.1 §7).

```ts
const ALTA_MCP = ["events"] as const
```

### `ALTA_SERVER` <Badge type="info" text="const" />

The server name every runtime knows Alta's own servers by.

```ts
const ALTA_SERVER = "alta"
```

### `KNOWN_MCP` <Badge type="info" text="const" />

The servers Alta's own charts register (the memory of `alta-os`, Alta's own `alta`): named without a warning.

```ts
const KNOWN_MCP = [ALTA_SERVER, "gbrain"] as const
```

### `MAX_MCP` <Badge type="info" text="const" />

```ts
const MAX_MCP = 8
```

### `MAX_MCP_SECRETS` <Badge type="info" text="const" />

The secrets one server may ask: they fill the executor's arguments `secret1` … `secret4`, in the chart's order.

```ts
const MAX_MCP_SECRETS = 4
```

### `MAX_MCP_ARGS` <Badge type="info" text="const" />

```ts
const MAX_MCP_ARGS = 16
```

### `MAX_MCP_TOOLS` <Badge type="info" text="const" />

```ts
const MAX_MCP_TOOLS = 64
```

### `MCP_SECRET_ARGS` <Badge type="info" text="const" />

```ts
const MCP_SECRET_ARGS = ["secret1", "secret2", "secret3", "secret4"] as const
```

### `MCP_TRANSPORTS` <Badge type="info" text="const" />

```ts
const MCP_TRANSPORTS = ["streamable-http", "sse"] as const
```

### `MCP_KEYS` <Badge type="info" text="const" />

```ts
const MCP_KEYS = ["title", "from", "args", "env", "headers", "secrets", "tools", "when", "share"] as const
```

### `McpFrom` <Badge type="info" text="type" />

```ts
type McpFrom =
  | { npm: string; version: string }
  | { pypi: string; version: string }
  | { url: string; transport?: (typeof MCP_TRANSPORTS)[number] }
  | { alta: (typeof ALTA_MCP)[number] };
```

### `McpSecret` <Badge type="info" text="interface" />

```ts
interface McpSecret { label: Text; hint?: Text }
```

### `McpServer` <Badge type="info" text="interface" />

```ts
interface McpServer {
  title?: Text;
  from: McpFrom;
  /** stdio only: literals or "$<value>". */
  args?: string[];
  /** stdio only: literals, "$<value>" or "secret:<id>". */
  env?: Record<string, string>;
  /** online address only: literals, "$<value>", "secret:<id>" or "Bearer secret:<id>". */
  headers?: Record<string, string>;
  secrets?: Record<string, McpSecret>;
  /** `space`: registered once per space under `<space>--<server>`, its secrets asked once (RFC 0020 §9). */
  share?: "space";
  /** The tools it gives: when written, an agent's `mcp.<server>.<tool>` must be one of them. */
  tools?: string[];
  when?: When;
}
```

### `McpServers` <Badge type="info" text="type" />

```ts
type McpServers = Record<string, McpServer>;
```

### `mcpOf` <Badge type="info" text="const" />

The servers a chart declares (an empty object when none, or when the field is not an object).

```ts
const mcpOf = (c: { mcp?: unknown }): McpServers => …
```

### `mcpWay` <Badge type="info" text="const" />

How a server is run: from a registry (`npm`, `pypi`), at an address (`url`), or Alta's own (`alta`).

```ts
const mcpWay = (s: McpServer): "npm" | "pypi" | "url" | "alta" | undefined => …
```

### `mcpName` <Badge type="info" text="const" />

The name a runtime registers the server under: Alta's own servers are `alta`, every other its id.

```ts
const mcpName = (id: string, s: McpServer): string => …
```

### `mcpPartId` <Badge type="info" text="const" />

The id of a server's generated part.

```ts
const mcpPartId = (id: string) => …
```

### `secretRefOf` <Badge type="info" text="const" />

The secret a string names ("secret:&lt;id&gt;"), or undefined.

```ts
const secretRefOf = (v: unknown): string | undefined => …
```

### `bearerRefOf` <Badge type="info" text="const" />

The secret a header's "Bearer secret:&lt;id&gt;" names, or undefined.

```ts
const bearerRefOf = (v: unknown): string | undefined => …
```

### `mcpHost` <Badge type="info" text="function" />

The host of an online server's address, or undefined (and for a loopback address, which never leaves the machine).

```ts
function mcpHost(s: McpServer): string | undefined
```

### `mcpSource` <Badge type="info" text="function" />

What the server is, in words: "npm @scope/name 1.2.3", "PyPI name 1.2.3", "https://…", "Alta (events)".

```ts
function mcpSource(s: McpServer): string
```

### `mcpParts` <Badge type="info" text="function" />

The generated part of each server (alta-chart §10a): `mcp-<server>`, executor `mcp.add { server }` (the install plan
adds `chart`), proven by `mcp { server }` under the name the runtime knows it by, undone by the runtime (the entry
before put back, the secrets it wrote taken away). A chart that already has a part of that id keeps its own.

```ts
function mcpParts(c: { mcp?: unknown; parts?: { id?: string }[] }): { id: string; title: Text; do: string; args: Record<string, string>; when?: When; undo: "auto"; proof: Check[] }[]
```

### `mcpAlive` <Badge type="info" text="function" />

The alive proof of each server (the guard reads it; a failure offers the part's step again).

```ts
function mcpAlive(c: { mcp?: unknown; proofs?: { alive?: { id?: string }[] } }): { id: string; check: Check; every: "1h"; part: string; when?: When }[]
```

### `mcpSecrets` <Badge type="info" text="function" />

The secrets of a server, each with the executor argument it fills (`secret1` …), in the chart's order.

```ts
function mcpSecrets(s: McpServer): { id: string; arg: string; label: Text; hint?: Text }[]
```

### `McpSpec` <Badge type="info" text="interface" />

What the runtime registers for one server, resolved from the chart and the release's values (the server builds it,
`server/runtimes/mcp-input.mjs`; core keeps the rule): `{ name, way, … }` where every "$&lt;value&gt;" is replaced by the
value and every "secret:&lt;id&gt;" by `{ secret: "<arg>" }`, the argument of the run that carries it. `alta` stays a
word: the server resolves it to its own program. Undefined when the server is not declared or its `when` fails.

```ts
interface McpSpec {
  name: string;
  way: "npm" | "pypi" | "url" | "alta";
  package?: string; version?: string;
  url?: string; transport?: string;
  alta?: string;
  args: string[];
  env: Record<string, string | { secret: string }>;
  headers: Record<string, string | { secret: string; prefix?: "Bearer " }>;
  secrets: { id: string; arg: string }[];
}
```

### `mcpSpec` <Badge type="info" text="function" />

```ts
function mcpSpec(c: { mcp?: unknown }, id: string, values: Record<string, unknown> = {}): McpSpec | undefined
```

### `mcpToolsNamed` <Badge type="info" text="function" />

The servers an agent's tools name: `mcp.<server>.<tool>` → [server, tool].

```ts
function mcpToolsNamed(tools: unknown): [string, string][]
```

### `McpProblem` <Badge type="info" text="interface" />

```ts
interface McpProblem { rule: string; field: string; msg: string; level?: "warning" }
```

### `mcpProblems` <Badge type="info" text="function" />

The problems of `mcp` (rules `chart.mcp`, `chart.mcp-alta`, `chart.mcp-secret`, `chart.mcp-tool`). `origin`: the
chart's; `kind`: its kind (a content, skill or runtime chart has none); `values`, `needs`: for the `when`s and the
"$&lt;value&gt;" references.

```ts
function mcpProblems(c: { mcp?: unknown; origin?: unknown; kind?: unknown; values?: unknown; agents?: unknown; space?: unknown }, o: { values: Record<string, Value>; needs?: Record<string, never> }): McpProblem[]
```

### `McpNetUse` <Badge type="info" text="interface" />

The network a chart's servers use (alta-chart §8): a registry at install, an online server at run time.

```ts
interface McpNetUse { field: string; why: string; phase: "install" | "run"; hosts?: string[]; online: boolean }
```

### `mcpNet` <Badge type="info" text="function" />

```ts
function mcpNet(c: { mcp?: unknown }): McpNetUse[]
```

### `mcpWidenings` <Badge type="info" text="function" />

What a new version adds to the servers (a widening, alta-chart §8): a server, another source, a secret, a header or variable.

```ts
function mcpWidenings(old: { mcp?: unknown }, next: { mcp?: unknown }): string[]
```

### `mcpLines` <Badge type="info" text="function" />

The consent step's lines for the servers that apply to these values: what runs, from where, and what the owner gives.

```ts
function mcpLines(c: { mcp?: unknown }, chosen: Record<string, unknown> = {}): { en: string[]; fr: string[] }
```
