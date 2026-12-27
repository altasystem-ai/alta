---
title: "core/charts/bundle.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/bundle.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/bundle.ts"><code>core/charts/bundle.ts</code></a> · <code>npm run docs:gen</code></p>

A bundle chart (kind `bundle`, RFC 0037, alta-chart-extensions-0.2 §3 "Bundles"): a whole service installed in one go. Its only content is a list of published charts, `requires.charts`, each installed as its own instance with its own release, role, values and needs. Nothing is copied: a bundle names its members, and the install plan installs the ones that are missing after one consent. Pure: no disk, no clock.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `BUNDLE_KIND` <Badge type="info" text="const" />

The kind of a bundle chart.

```ts
const BUNDLE_KIND = "bundle"
```

### `BUNDLE_MIN` <Badge type="info" text="const" />

How many members a bundle lists: 2 to 12.

```ts
const BUNDLE_MIN = 2
```

### `BUNDLE_MAX` <Badge type="info" text="const" />

```ts
const BUNDLE_MAX = 12
```

### `BUNDLE_MEMBER_KINDS` <Badge type="info" text="const" />

The kinds a member may be: never a system, a runtime or another bundle (no nesting).

```ts
const BUNDLE_MEMBER_KINDS = ["agent", "team", "module", "skill", "content"] as const
```

### `BUNDLE_FORBIDDEN` <Badge type="info" text="const" />

What a bundle never has: it installs its members, and nothing of its own.

```ts
const BUNDLE_FORBIDDEN = ["agents", "automations", "skills", "services", "signins", "needs", "values", "mcp", "flows", "hooks", "repairs", …
```

### `BundleMember` <Badge type="info" text="interface" />

One member of a bundle: an entry of its `requires.charts`.

```ts
interface BundleMember { id: string; version?: string; optional?: boolean }
```

### `isBundle` <Badge type="info" text="const" />

Is this chart a bundle?

```ts
const isBundle = (c: { kind?: unknown } | null | undefined): boolean => …
```

### `bundleMembers` <Badge type="info" text="function" />

The members of a bundle, in its order (the entries of `requires.charts`); empty for any other chart.

```ts
function bundleMembers(c: { kind?: unknown; requires?: unknown } | null | undefined): BundleMember[]
```

### `bundleChosen` <Badge type="info" text="const" />

The members this install leaves out: the optional ones the owner unticked (`without`). A member that is not optional
is always installed: leaving it out is refused by the server, never silently ignored.

```ts
const bundleChosen = (c: { kind?: unknown; requires?: unknown }, without: readonly string[] = []): BundleMember[] => …
```

### `bundleReady` <Badge type="info" text="function" />

The generated ready proofs of a bundle: one `chart { id, version }` per member that is not optional. Nothing to
declare, and nothing an author could not write (the check `chart` exists).

```ts
function bundleReady(c: { kind?: unknown; requires?: unknown }): Check[]
```

### `withBundleProofs` <Badge type="info" text="function" />

A bundle with its generated ready proofs (any other chart is returned as it is).

```ts
function withBundleProofs<C extends { kind?: unknown; requires?: unknown; proofs?: unknown }>(c: C): C
```

### `BundleProblem` <Badge type="info" text="interface" />

One problem of a bundle: its rule, its field, the words.

```ts
interface BundleProblem { rule: "chart.bundle" | "chart.bundle-roles"; field: string; msg: string; level?: "warning" }
```

### `KnownMember` <Badge type="info" text="type" />

A member as the reader knows it (the catalog, the index): what the rules read of it.

```ts
type KnownMember = { id: string; kind?: unknown; version?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown };
```

### `bundleProblems` <Badge type="info" text="function" />

The problems of a bundle (rules `chart.bundle`, `chart.bundle-roles`). Alone, the shape: 2 to 12 members, each once,
no part, no agent, no capability, nothing of its own. With `others` (the charts the reader knows: the catalog, the
index), the members it knows too: each is of a kind a bundle may list, of a scope the bundle may hold, and no two of
them give the same role in the space (one of them would be refused at its install, `RoleTaken`).

```ts
function bundleProblems(c: Record<string, unknown>, others?: readonly KnownMember[]): BundleProblem[]
```
