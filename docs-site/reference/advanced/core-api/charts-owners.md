---
title: "core/charts/owners.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/owners.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/owners.ts"><code>core/charts/owners.ts</code></a> · <code>npm run docs:gen</code></p>

What an installed chart owns on a machine (docs/standards/alta-chart-extensions-0.2.md, "One owner per object"): the agents it declares, its automations (by key), the flows it ships (by id), the MCP servers it connects (by their name in the runtime, the shared Alta server left out) and, for a chart with no agent whose plugins go to the main agent (§10b), the skills it gives it: the main agent itself is nobody's. Two installed charts never own the same object: an install that would is refused before anything is recorded, naming the owner and how to rename; a removal never undoes an object another installed chart also declares. With spaces (RFC 0020 §5) "installed" means "in the same set of runtime names" (`nameSet`). Services have their own registry (alta-chart §9, `services`). Pure: the caller reads the releases.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `OWNED_KINDS` <Badge type="info" text="const" />

```ts
const OWNED_KINDS = ["agent", "automation", "flow", "mcp", "skill"] as const
```

### `OwnedKind` <Badge type="info" text="type" />

```ts
type OwnedKind = (typeof OWNED_KINDS)[number];
```

### `Owned` <Badge type="info" text="interface" />

One object a chart owns: its kind and its id (an agent id, an automation key, a flow id, an MCP server's name, a skill of the main agent).

```ts
interface Owned { kind: OwnedKind; id: string }
```

### `OwnerConflict` <Badge type="info" text="interface" />

An object a chart would own that another installed chart owns already.

```ts
interface OwnerConflict extends Owned { owner: string; /** The plugin of the chart that brings the object (§10b): its author names it, not the chart. */ plugin?: string }
```

### `nameSet` <Badge type="info" text="const" />

The set of runtime names an instance's objects are in (RFC 0020 §5): the machine scope and `default` share one set
(bare names, ""), every other space is a set of its own. "One owner per object" holds within one set.

```ts
const nameSet = (scope: string): string => …
```

### `sameNameSet` <Badge type="info" text="const" />

Whether two instances' objects can collide: their scopes are in one set of runtime names.

```ts
const sameNameSet = (a: string, b: string): boolean => …
```

### `ownedKey` <Badge type="info" text="const" />

`<kind>:<id>`, the key of an owned object (the plan's `keep`).

```ts
const ownedKey = (o: Owned) => …
```

### `ownedBy` <Badge type="info" text="function" />

The objects a chart owns once installed.

```ts
function ownedBy(c: Pick<Chart, "agents" | "automations" | "flows" | "mcp">): Owned[]
```

### `ownedByPart` <Badge type="info" text="function" />

The object a part's undo would put away (agent.create, automation.enable, flow.add, mcp.add), or undefined.

```ts
function ownedByPart(p: Pick<ChartPart, "do" | "args">, args: Record<string, unknown> = p.args ?? {}, c?: Pick<Chart, "mcp">): Owned | undefined
```

### `ownerConflicts` <Badge type="info" text="function" />

The objects `c` would own that one of `others` (installed charts, never `c` itself) owns already, in the order of
`others`: the first chart that declares an object is its owner.

```ts
function ownerConflicts(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp" | "skills">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">[]): OwnerConflict[]
```

### `sharedWith` <Badge type="info" text="function" />

`<kind>:<id>` → the other installed chart that declares it too: what a removal of `c` leaves in place. A server two
instances of a space declare with `share: "space"` is one server of the space (RFC 0020 §9): never a conflict, kept
while one of them is installed.

```ts
function sharedWith(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp" | "space">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp" | "space">[]): Record<string, string>
```

### `usedLast` <Badge type="info" text="function" />

The shared servers `c` uses that no other instance of its space (`others`) declares with `share: "space"` or uses:
`c` is the last, so its removal takes them away (RFC 0020 §9, "taken away with the last instance that declares or
uses it"). Normally empty: a server's declarer is removed last, as long as an instance uses it it keeps it.

```ts
function usedLast(c: Pick<Chart, "id" | "space">, others: readonly Pick<Chart, "id" | "mcp" | "space">[]): string[]
```

### `sharedHeld` <Badge type="info" text="function" />

The servers `c` declares with `share: "space"` that one of `others` (the instances of its space installed before it)
declares the same way: registered once per space, by the first; `c`'s own step only proves it is there.

```ts
function sharedHeld(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">[]): string[]
```

### `renameHint` <Badge type="info" text="function" />

What to change in the chart `id` so that it owns its own object, in one line.

```ts
function renameHint(x: Owned): string
```

### `conflictDetail` <Badge type="info" text="function" />

The refusal of an install whose chart would own objects another installed chart owns: one sentence per object.

```ts
function conflictDetail(id: string, conflicts: readonly OwnerConflict[]): string
```
