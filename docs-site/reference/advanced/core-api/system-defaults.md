---
title: "core/system/defaults.ts"
type: "reference"
outline: [2,3]
---

# `core/system/defaults.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/defaults.ts"><code>core/system/defaults.ts</code></a> · <code>npm run docs:gen</code></p>

The machine's default provider of each kind of account, in alta.system/1 (docs/standards/alta-system-1.md §3d, RFC 0031 §6): which provider a kind goes to by default (the owner's answer, else the default space's binding, else what the machine's charts are bound to already), the instances whose need follows it, and those that keep their own, with why. Pure: the shapes, the closed lists, the rows the server builds from the release records, the answers file and the spaces file (`defaultRows`), what a change of the default can be changed to on this host (`bindingChoices`) and the problems (`defaultsProblems`, called by `systemProblems`). A page reads these rows; it never computes who follows what.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `DEFAULT_KINDS` <Badge type="info" text="const" />

The kinds a machine has a default of: those of the `account` section, and the channel (RFC 0040): the channels
connected add up, and the default channel is where an agent writes when nobody wrote to it first.

```ts
const DEFAULT_KINDS: readonly NeedKind[]
```

### `OWN_REASONS` <Badge type="info" text="const" />

Why a need keeps its own provider instead of the default (closed): `pinned` (its chart allows one provider, or pins
a model), `ask` (its chart says `reuse: "ask"`), `space` (its space has its own default of the kind), `picked` (bound to
another provider than the default: the owner picked it for this instance).

```ts
const OWN_REASONS = ["pinned", "ask", "space", "picked"] as const
```

### `OwnReason` <Badge type="info" text="type" />

```ts
type OwnReason = (typeof OWN_REASONS)[number];
```

### `DefaultUse` <Badge type="info" text="interface" />

A need of an instance and the provider it is bound to (with the tier it asks for, for a mind).

```ts
interface DefaultUse { instance: string; need: string; provider: string; tier?: MindTier }
```

### `DefaultOwn` <Badge type="info" text="interface" />

```ts
interface DefaultOwn extends DefaultUse { why: OwnReason }
```

### `SystemDefault` <Badge type="info" text="interface" />

```ts
interface SystemDefault {
  kind: NeedKind;
  /** The machine's default of the kind (`machineDefault`). Absent: none chosen yet. */
  provider?: string;
  /** A mind: the tier every need that follows the default asks for, when they all ask for one tier. */
  tier?: MindTier;
  /** The needs that follow the default: a change of the default changes them. */
  follow: DefaultUse[];
  /** The needs that keep their own provider, and why. */
  own: DefaultOwn[];
}
```

### `DefaultNeed` <Badge type="info" text="interface" />

A need as `defaultRows` reads it: its chart's declaration (`needsOf`).

```ts
interface DefaultNeed { kind: NeedKind; reuse?: "owner" | "ask"; model?: unknown; tier?: unknown; accept?: unknown; features?: unknown }
```

### `DefaultsInput` <Badge type="info" text="interface" />

```ts
interface DefaultsInput {
  /** The owner's default of each kind, from the answers file (`ownerFromAnswers`). */
  owner: Partial<Record<NeedKind, string>>;
  /** The spaces file's spaces and their own defaults (`bindings`). */
  spaces: readonly { id: string; bindings?: Partial<Record<NeedKind, string>> }[];
  /** Each instance: its needs, as its chart declares them, and its release's bindings; `system`: the system chart's. */
  releases: readonly { chart: string; space: string; project?: string; system?: boolean; needs: Readonly<Record<string, DefaultNeed>>; bindings?: Readonly<Record<string, string>> }[];
}
```

### `machineDefault` <Badge type="info" text="function" />

The machine's default of a kind: the owner's answer (the answers file), else the default space's binding, else what
is bound already: the one provider the system chart's needs of the kind are bound to (the setup's choice), else the
one provider every need of the kind of the machine scope and `default` is bound to. A machine set up never says
"not chosen yet" of a kind its charts all use the same way.

```ts
function machineDefault(kind: NeedKind, input: Pick<DefaultsInput, "owner" | "spaces"> & Partial<Pick<DefaultsInput, "releases">>): string | undefined
```

### `pinsProvider` <Badge type="info" text="const" />

Does a need pin its provider: one candidate in the whole table, or a pinned model?

```ts
const pinsProvider = (n: DefaultNeed): boolean => …
```

### `defaultRows` <Badge type="info" text="function" />

The document's `defaults` (§3d): one row per kind of account that has a default or a need bound on this machine, in
the order of the need kinds. A need bound to a provider (never `none`) is `own` when its chart pins its provider
(`pinned`), says `reuse: "ask"` (`ask`), when its space other than the machine and `default` has its own default of
the kind, or `default`'s differs from the machine's (`space`), or when it is bound to another provider than the
default (`picked`); a kind the other defaults leave one provider of has no row. Else it `follow`s (with no default yet: every such need, which a default would bind).

```ts
function defaultRows(input: DefaultsInput): SystemDefault[]
```

### `refusedOn` <Badge type="info" text="function" />

Why this host cannot take a provider, in words, or undefined when it can (`hostCarries`, said).

```ts
function refusedOn(p: Provider, host: Host | undefined): Text | undefined
```

### `BindingChoice` <Badge type="info" text="interface" />

A provider a default can be changed to: the current one marked, connected or not, refused with why on this host.

```ts
interface BindingChoice { provider: string; current?: true; connected: boolean; refused?: Text }
```

### `bindingChoices` <Badge type="info" text="function" />

The providers of a kind a default can be changed to, in the table's order: each with `current` (the default now),
`connected` (its sign-ins hold, or it has none, or a connected provider shares its tool) and, when this host cannot
take it, or when it works beside other providers than the machine's defaults (`owner`), `refused` with why.

```ts
function bindingChoices(kind: NeedKind, current: string | undefined, o: { host?: Host; connected?: readonly string[]; owner?: Beside } = {}): BindingChoice[]
```

### `DefaultsProblem` <Badge type="info" text="interface" />

```ts
interface DefaultsProblem { rule: "system.defaults" | "system.key" | "system.status"; field: string; msg: string }
```

### `defaultsProblems` <Badge type="info" text="function" />

The problems of the document's `defaults` (rule `system.defaults`). `instances`: its releases' references.

```ts
function defaultsProblems(list: unknown, ctx: { instances: ReadonlySet<string> }): DefaultsProblem[]
```
