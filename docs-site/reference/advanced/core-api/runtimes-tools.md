---
title: "core/runtimes/tools.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/tools.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/tools.ts"><code>core/runtimes/tools.ts</code></a> · <code>npm run docs:gen</code></p>

The Alta tools (alta-runtime §6): one closed vocabulary of tools for every runtime. An agent's `permissions.tools.allow` and `deny` name these; each adapter's manifest says which of its own units give each one (`tools.map`), and `translateTools` turns the chart's lists into the units the runtime switches on and off. The validator's floor, network, agent-to-agent and peer lists come from this table, never from a manifest. Pure. runtimes/lib/tools.mjs is the same table and the same function in plain JavaScript, for the adapters (a test keeps the two in step).

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2) · [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1) · [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1) · [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1) · [alta.thread/0.1: threads between agents of one space](/reference/advanced/specs/alta-thread-0.1)

## Exports

### `AltaTool` <Badge type="info" text="interface" />

One Alta tool and its columns in §6.

```ts
interface AltaTool {
  id: string;
  /** A community chart never allows it (alta-chart §8). */
  floor?: true;
  /** It reaches the network where the agent chooses. */
  net?: true;
  /** It reaches another agent (`multi-agent`). */
  multi?: true;
  /** It reaches an agent of another chart of the same space, through the engine (a thread, RFC 0023): no `multi-agent`. */
  peer?: true;
  /** It acts only on the agent itself: only an inner tool may be in a manifest's `always`. */
  inner?: true;
}
```

### `TOOLS` <Badge type="info" text="const" />

The Alta tools, in the order of §6 (MCP tools, `mcp.<server>.<tool>`, are not listed: see `isAltaTool`).

```ts
const TOOLS: readonly AltaTool[]
```

### `MCP_TOOL` <Badge type="info" text="const" />

An MCP tool: `mcp.<server>.<tool>`, or `mcp.<server>.*` for every tool of a server (never of Alta's own, whose tools are given one by one).

```ts
const MCP_TOOL = /^mcp\.([a-z0-9][a-z0-9_-]*)\.(\*|[a-z0-9][a-z0-9_-]*)$/
```

### `UNIT` <Badge type="info" text="const" />

A unit of a runtime: the smallest thing it switches on or off for one agent.

```ts
const UNIT = /^[a-z][a-z0-9_.-]*$/
```

### `TOOL_IDS` <Badge type="info" text="const" />

```ts
const TOOL_IDS: readonly string[]
```

### `isAltaTool` <Badge type="info" text="const" />

Is it an Alta tool (of the table, or an MCP tool)?

```ts
const isAltaTool = (id: unknown): id is string => …
```

### `isInnerTool` <Badge type="info" text="const" />

An inner tool: one a manifest may give every agent (`always`).

```ts
const isInnerTool = (id: unknown): boolean => …
```

### `toolsFloor` <Badge type="info" text="const" />

The tools a community chart may never allow.

```ts
const toolsFloor = (): string[] => …
```

### `netTools` <Badge type="info" text="const" />

The tools that reach the network where the agent chooses.

```ts
const netTools = (): string[] => …
```

### `multiTools` <Badge type="info" text="const" />

The tools that reach another agent.

```ts
const multiTools = (): string[] => …
```

### `peerTools` <Badge type="info" text="const" />

The tools that reach an agent of another chart of the space through the engine (column Peer).

```ts
const peerTools = (): string[] => …
```

### `altaToolFor` <Badge type="info" text="function" />

The Alta tool to write in place of a name that is not one: a runtime's own unit that gives exactly one Alta tool
(by the manifests' maps), or an MCP tool written the way a runtime names it. Undefined when none fits.

```ts
function altaToolFor(name: string, manifests: readonly { tools?: Partial<ToolsBlock> | unknown }[]): string | undefined
```

### `ToolsBlock` <Badge type="info" text="interface" />

How a manifest gives the Alta tools (alta-runtime §2).

```ts
interface ToolsBlock {
  map: Record<string, string | string[]>;
  always?: string[];
  mcp?: string;
}
```

### `ToolLists` <Badge type="info" text="interface" />

```ts
interface ToolLists { allow?: readonly string[]; deny?: readonly string[] }
```

### `Translation` <Badge type="info" text="interface" />

```ts
interface Translation {
  /** The units switched on for the agent. */
  on: string[];
  /** Every other unit of the manifest. */
  off: string[];
  /** Allowed tools the agent is installed without (a unit off, or none on this runtime). */
  narrowed: string[];
  /** Denied tools the runtime gives anyway (in `always`): the chart is refused on this runtime. */
  unenforceable: string[];
}
```

### `unitsOf` <Badge type="info" text="function" />

The units a manifest gives an Alta tool ([] when it has none).

```ts
function unitsOf(tool: string, manifest: { tools?: Partial<ToolsBlock> | unknown }): string[]
```

### `translateTools` <Badge type="info" text="function" />

The chart's lists of one agent, on one runtime (alta-runtime §6, rules 1 to 4): the units on and off, the allowed
tools narrowed, the denied tools the runtime cannot take away. `on` follows the order of `allow`; `off` the order
of the manifest, then the MCP units the lists name.

```ts
function translateTools(tools: ToolLists, manifest: { tools?: Partial<ToolsBlock> | unknown }): Translation
```

### `nativeLists` <Badge type="info" text="function" />

The runtime's own allow and deny lists for one agent: allow, the units on (in the order of `allow`); deny, the
units of the denied tools (in the order of `deny`). For a map of one unit per tool, the chart's lists unit for unit.

```ts
function nativeLists(tools: ToolLists, manifest: { tools?: Partial<ToolsBlock> | unknown }): { allow: string[]; deny: string[] }
```

### `ALTA_SERVER_WORD` <Badge type="info" text="const" />

The name every manifest and every chart knows Alta's own MCP server by: `mcp.alta.<tool>`, units of the server `alta`.

```ts
const ALTA_SERVER_WORD = "alta"
```

### `ALTA_SERVED` <Badge type="info" text="const" />

The Alta tools Alta's own server serves to the agents of an instance, each with its MCP tool name (the unit a manifest
maps it to is that tool of the server `alta`). An agent that allows one of them, or an `mcp.alta.<tool>`, gets its
instance's Alta server (the generated part `alta`, alta-chart §10a).

```ts
const ALTA_SERVED: Readonly<Record<string, string>>
```

### `altaUnits` <Badge type="info" text="function" />

The units of an agent with the server `alta` written as its instance's (`RenderInput.alta`, alta-runtime §3): each
unit that the manifest's MCP pattern reads as a tool of the server `alta` takes the server `alta` (`alta__event_emit` →
`alta-3f9a0c71e2__event_emit`); every other unit is kept. Without a pattern, or without `alta`, the units as they are.

```ts
function altaUnits(units: readonly string[], manifest: { tools?: Partial<ToolsBlock> | unknown }, alta: string | undefined): string[]
```
