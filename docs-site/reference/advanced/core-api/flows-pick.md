---
title: "core/flows/pick.ts"
type: "reference"
outline: [2,3]
---

# `core/flows/pick.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/flows/pick.ts"><code>core/flows/pick.ts</code></a> · <code>npm run docs:gen</code></p>

A pick (alta-flow-0.1 §5.4): a human step that asks a person to keep some of the items an earlier step proposed. The step named by `items` leaves `items.json` in its folder; the person keeps some ids; the step writes `picked.json` in its first `writes` folder. Pure: the engine reads and writes the files, these functions say what they may hold and what an answer means. No disk, no clock.

**Standards that cite this file**: [alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages](/reference/advanced/specs/alta-decisions-0.1) · [alta.flow/0.1: a flow of work](/reference/advanced/specs/alta-flow-0.1)

## Exports

### `ITEMS_FILE` <Badge type="info" text="const" />

The file the step named by `items` leaves in its folder, and the one a pick writes in its first `writes` folder.

```ts
const ITEMS_FILE = LIST_FILE
```

### `PICKED_FILE` <Badge type="info" text="const" />

```ts
const PICKED_FILE = "picked.json"
```

### `ITEM_ID` <Badge type="info" text="const" />

The id of an item: a name, as in a list a step's `each` runs over (`listItems`, RFC 0024): the same file, the same
grammar, so that one `items.json` can be both picked from and gone through.

```ts
const ITEM_ID = NAME
```

### `MAX_ITEM_TITLE` <Badge type="info" text="const" />

```ts
const MAX_ITEM_TITLE = 120
```

### `MAX_PICK_COMMENT` <Badge type="info" text="const" />

```ts
const MAX_PICK_COMMENT = 4000
```

### `PickItem` <Badge type="info" text="interface" />

```ts
interface PickItem { id: string; title: string; file?: string }
```

### `PickAnswer` <Badge type="info" text="interface" />

```ts
interface PickAnswer { picked: string[]; comment?: string }
```

### `Picked` <Badge type="info" text="interface" />

What `picked.json` holds: the items kept, in the order of `items.json`, the ids left, and the comment.

```ts
interface Picked { picked: PickItem[]; left: string[]; comment?: string }
```

### `itemsProblems` <Badge type="info" text="function" />

The problems of the content of an `items.json` (empty = it can be offered).

```ts
function itemsProblems(doc: unknown): string[]
```

### `readItems` <Badge type="info" text="function" />

The items of an `items.json`, or null when it is not valid (the step that wrote it then fails: `itemsError`).

```ts
function readItems(doc: unknown): PickItem[] | null
```

### `itemsError` <Badge type="info" text="const" />

The error of the step instance that wrote no valid `items.json` under `name`: the owner is never asked to choose among nothing.

```ts
const itemsError = (instance: string, name: string) => …
```

### `pickBounds` <Badge type="info" text="function" />

How many may be kept, with the defaults: min 0, max all the items.

```ts
function pickBounds(step: Pick<FlowStep, "pick">, count: number): { min: number; max: number }
```

### `pickProblem` <Badge type="info" text="function" />

Why a person's answer to a pick cannot be taken (null: it can): `picked` a list of ids of the items, each once, at
least `min`, at most `max`. With a verdict, keeping nothing is a no, so it says what to change (a comment).

```ts
function pickProblem(step: Pick<FlowStep, "pick" | "verdict">, items: readonly PickItem[], answer: unknown): string | null
```

### `pickedOf` <Badge type="info" text="function" />

What `picked.json` holds for a valid answer: the items kept in the order of `items.json`, the ids left, the comment.

```ts
function pickedOf(items: readonly PickItem[], answer: PickAnswer): Picked
```

### `pickOutcome` <Badge type="info" text="function" />

The outcome of a valid answer (given to `settle`): done, with a note of how many were kept. With a verdict, keeping
one or more is a yes and keeping none a no, which sends the work back with the comment.

```ts
function pickOutcome(step: Pick<FlowStep, "verdict">, items: readonly PickItem[], answer: PickAnswer): Outcome & { ok: true }
```

### `pickNote` <Badge type="info" text="const" />

The note a pick leaves on its step instance: "&lt;kept&gt; of &lt;proposed&gt; kept".

```ts
const pickNote = (kept: number, of: number) => …
```

### `keptOf` <Badge type="info" text="function" />

How many items a pick kept, read back from its note (the fact `picked` of `person.answered`); undefined for another note.

```ts
function keptOf(note: unknown): number | undefined
```
