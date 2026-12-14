---
title: "core/knowledge/profile.ts"
type: "reference"
outline: [2,3]
---

# `core/knowledge/profile.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/knowledge/profile.ts"><code>core/knowledge/profile.ts</code></a> · <code>npm run docs:gen</code></p>

alta.profile/0.1: the profile of a space (docs/standards/alta-knowledge-0.1.md §1). A few short blocks about the space (or about one chart's work in it), each empty, proposed by an agent, or confirmed by the owner. The file is written by the owner's server only; this module says what the file may hold (`checkProfile`), what state a block is in (`blockState`, the one function every page and engine reads), whether a flow's or a step's requirement holds (`blocksHold`), and what a gesture does to a block (`applyGesture`). Pure: no disk, no clock, no keychain (the key of the seal is a parameter).

**Standards that cite this file**: [alta.flow/0.1: a flow of work](/reference/advanced/specs/alta-flow-0.1) · [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1) · [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `PROFILE_SCHEMA` <Badge type="info" text="const" />

```ts
const PROFILE_SCHEMA = "alta.profile/0.1"
```

### `BLOCK_ID` <Badge type="info" text="const" />

The id of a block in a chart: a plain word.

```ts
const BLOCK_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `BLOCK_KEY` <Badge type="info" text="const" />

The key of a block in a space: its id (a `space` block), or `<chart id>/<id>` (a `chart` block).

```ts
const BLOCK_KEY = /^(?:[a-z][a-z0-9-]{1,40}\/)?[a-z][a-z0-9-]{0,31}$/
```

### `BLOCK_MAX` <Badge type="info" text="const" />

How long a block's text may be, in characters: the declaration's `max`, 100 to 4000, 1500 when it says none.

```ts
const BLOCK_MAX = { min: 100, max: 4000, default: 1500 } as const
```

### `WHY_MAX` <Badge type="info" text="const" />

```ts
const WHY_MAX = 300
```

### `FROM_MAX` <Badge type="info" text="const" />

```ts
const FROM_MAX = 8
```

### `PROPOSALS_PER_WEEK` <Badge type="info" text="const" />

A proposal of one block by one chart is accepted this many times in 7 days at most.

```ts
const PROPOSALS_PER_WEEK = 3
```

### `WEEK_MS` <Badge type="info" text="const" />

```ts
const WEEK_MS = 7 * 24 * 3600_000
```

### `BLOCK_STATES` <Badge type="info" text="const" />

```ts
const BLOCK_STATES = ["empty", "proposed", "confirmed"] as const
```

### `BlockState` <Badge type="info" text="type" />

```ts
type BlockState = (typeof BLOCK_STATES)[number];
```

### `BLOCK_REASONS` <Badge type="info" text="const" />

Why a block reads otherwise than its file says (the machine's document says it).

```ts
const BLOCK_REASONS = ["SealInvalid", "NoDeclarer"] as const
```

### `BlockReason` <Badge type="info" text="type" />

```ts
type BlockReason = (typeof BLOCK_REASONS)[number];
```

### `Confirmed` <Badge type="info" text="interface" />

`rev`: the revision the text was confirmed at (a later proposal raises the block's `rev`, never this one).

```ts
interface Confirmed { text: string; at: string; by: "owner"; rev: number; seal: string }
```

### `Proposed` <Badge type="info" text="interface" />

```ts
interface Proposed { text: string; by: string; agent?: string; at: string; why?: string; from?: string[] }
```

### `Declined` <Badge type="info" text="interface" />

```ts
interface Declined { at: string; by: string }
```

### `Block` <Badge type="info" text="interface" />

```ts
interface Block { rev: number; confirmed?: Confirmed; proposed?: Proposed; declined?: Declined }
```

### `Profile` <Badge type="info" text="interface" />

```ts
interface Profile { schema: typeof PROFILE_SCHEMA; space: string; blocks: Record<string, Block> }
```

### `blockKey` <Badge type="info" text="const" />

The key of a block a chart declares: its id for a `space` block, `<chart id>/<id>` for a `chart` block.

```ts
const blockKey = (chart: string, decl: { id: string; scope: string }) => …
```

### `chartOfBlock` <Badge type="info" text="const" />

The chart a block belongs to (a `chart` block), or undefined (a `space` block).

```ts
const chartOfBlock = (key: string): string | undefined => …
```

### `textProblem` <Badge type="info" text="function" />

A block's text: Markdown, 1 to `max` characters, never something that looks like a key or a token. Empty: it fits.

```ts
function textProblem(text: unknown, max: number = BLOCK_MAX.default): string | undefined
```

### `ProfileEnv` <Badge type="info" text="interface" />

```ts
interface ProfileEnv {
  /** The `max` of each block's declaration, by key. A block not listed is checked against the widest max (4000). */
  max?: Readonly<Record<string, number>>;
}
```

### `checkProfile` <Badge type="info" text="function" />

Problems of a profile file (empty = valid). Each message ends with its rule, `(profile.format)`.

```ts
function checkProfile(doc: unknown, env: ProfileEnv = {}): string[]
```

### `SealCheck` <Badge type="info" text="interface" />

What the server knows to check a seal: the space, and the key it keeps in the owner's keychain.

```ts
interface SealCheck { space: string; secret: Uint8Array | string }
```

### `BlockView` <Badge type="info" text="interface" />

What a page shows of a block: its state, whether a change waits beside a confirmed text, and why it reads so.

```ts
interface BlockView { state: BlockState; change?: true; reason?: BlockReason }
```

### `blockState` <Badge type="info" text="function" />

The state of a block (§1). `empty`: nothing written; `proposed`: an agent proposed a text; `confirmed`: the owner
confirmed one (with `change` when a newer proposal waits beside it). With `seal` given, a confirmed text whose seal
does not hold is read as proposed (reason `SealInvalid`). `declared`: false when no chart of the space declares the
block any more (reason `NoDeclarer`; the block stays, it is the owner's data).

```ts
function blockState(block: Block | undefined, key: string, opts: { seal?: SealCheck; declared?: boolean } = {}): BlockView
```

### `BlockNeed` <Badge type="info" text="type" />

At least: `proposed` holds for a proposed or confirmed block, `confirmed` for a confirmed one.

```ts
type BlockNeed = "proposed" | "confirmed";
```

### `BLOCK_NEEDS` <Badge type="info" text="const" />

```ts
const BLOCK_NEEDS: readonly BlockNeed[]
```

### `blocksHold` <Badge type="info" text="function" />

Whether a flow's or a step's `requires.blocks` holds (§7): every block named is at least in the state it needs. `keyOf`
turns a key written in the flow into the key in the profile (a chart block written by its id). Returns the keys that
do not hold, in the order of the requirement: empty means it holds.

```ts
function blocksHold(requires: Readonly<Record<string, BlockNeed>> | undefined, profile: Pick<Profile, "blocks"> | undefined, opts: { keyOf?: (k: string) => string; seal?: SealCheck } = {}): string[]
```

### `waitLine` <Badge type="info" text="const" />

The line a person's refused start shows, one per block, in each language (§7).

```ts
const waitLine = (key: string, need: BlockNeed) => …
```

### `proposalAllowed` <Badge type="info" text="function" />

Whether a chart may propose a block again (§1): fewer than 3 proposals of that block by that chart in the 7 days
before `now`. `times`: when its earlier proposals of that block were accepted (ISO 8601).

```ts
function proposalAllowed(times: readonly string[], now: string): boolean
```

### `Gesture` <Badge type="info" text="type" />

A gesture on a block (§1): an agent's proposal, or one of the owner's four. `rev`: the revision the gesture saw.

```ts
type Gesture =
  | { do: "propose"; rev?: number; text: string; by: string; agent?: string; why?: string; from?: string[] }
  | { do: "confirm"; rev: number }
  | { do: "write"; rev: number; text: string }
  | { do: "decline"; rev: number; disputedBy?: string }
  | { do: "clear"; rev: number };
```

### `GestureRefusal` <Badge type="info" text="type" />

Why a gesture is refused.

```ts
type GestureRefusal = "StaleRev" | "NothingProposed" | "BadText";
```

### `GestureResult` <Badge type="info" text="type" />

```ts
type GestureResult = { ok: true; block: Block; event: { name: string; data: Record<string, string | number | boolean> } } | { ok: false; reason: GestureRefusal; detail?: string };
```

### `applyGesture` <Badge type="info" text="function" />

What a gesture does to a block (§1), as the server applies it: the block after it, and the event it says. A gesture
of the owner names the `rev` it saw; an older one is refused (`StaleRev`), so no change is lost. A proposal raises
the revision and keeps a confirmed text; a confirmation seals the proposal's text with the server's key. `max`: the
block's declared max. Pure: the time is given.

```ts
function applyGesture(block: Block | undefined, key: string, g: Gesture, ctx: { at: string; seal: SealCheck; max?: number }): GestureResult
```
