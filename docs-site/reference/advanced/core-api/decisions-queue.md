---
title: "core/decisions/queue.ts"
type: "reference"
outline: [2,3]
---

# `core/decisions/queue.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/decisions/queue.ts"><code>core/decisions/queue.ts</code></a> · <code>npm run docs:gen</code></p>

The owner's queue of decisions, alta.decisions/0.1 (docs/standards/alta-decisions-0.1.md, RFC 0022 §2): one list per machine of what the owner is asked, every space together, each item tagged with its space. Its sources are the people asked by flows (the `asking` rows of the flows API), the todos of the machine's document and the profile blocks that wait for the owner; the server reads them, gives them to `decisionQueue` with the queue it wrote last, and writes what comes back. A page and the command line show it; they never merge the sources themselves. Pure: the sources, the previous queue and the time are parameters. No disk, no clock, no network.

**Standards that cite this file**: [alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages](/reference/advanced/specs/alta-decisions-0.1)

## Exports

### `DECISIONS_FORMAT` <Badge type="info" text="const" />

```ts
const DECISIONS_FORMAT = "alta.decisions/0.1"
```

### `DECISION_KINDS` <Badge type="info" text="const" />

Where an item comes from (closed): a person's step of a run, a todo of the machine's document, a profile block.

```ts
const DECISION_KINDS = ["step", "todo", "block"] as const
```

### `DecisionKind` <Badge type="info" text="type" />

```ts
type DecisionKind = (typeof DECISION_KINDS)[number];
```

### `DECISION_ASKS` <Badge type="info" text="const" />

What the owner is asked (closed): a step's own `ask`, a plan card (a todo), a block to confirm.

```ts
const DECISION_ASKS = ["review", "pick", "files", "text", "card", "confirm"] as const
```

### `DecisionAsk` <Badge type="info" text="type" />

```ts
type DecisionAsk = (typeof DECISION_ASKS)[number];
```

### `DECISION_OUTCOMES` <Badge type="info" text="const" />

How an item left the queue (closed).

```ts
const DECISION_OUTCOMES = ["yes", "no", "picked", "given", "confirmed", "declined", "done", "gone"] as const
```

### `DecisionOutcome` <Badge type="info" text="type" />

```ts
type DecisionOutcome = (typeof DECISION_OUTCOMES)[number];
```

### `DECISION_BY` <Badge type="info" text="const" />

Who closed it (closed): the owner's page, the command line, a standing agreement, the engine (a cause gone).

```ts
const DECISION_BY = ["owner", "cli", "agreement", "engine"] as const
```

### `DecisionBy` <Badge type="info" text="type" />

```ts
type DecisionBy = (typeof DECISION_BY)[number];
```

### `KIND_RULES` <Badge type="info" text="const" />

The asks, the outcomes and the closers each kind allows.

```ts
const KIND_RULES: Record<DecisionKind, { asks: readonly DecisionAsk[]; outcomes: readonly DecisionOutcome[]; by: readonly DecisionBy[] }>
```

### `CLOSED_DAYS` <Badge type="info" text="const" />

How long a closed item stays in the queue, and how many at most.

```ts
const CLOSED_DAYS = 7
```

### `MAX_CLOSED` <Badge type="info" text="const" />

```ts
const MAX_CLOSED = 200
```

### `MAX_LATER_DAYS` <Badge type="info" text="const" />

How far an item may be put aside (`later`).

```ts
const MAX_LATER_DAYS = 7
```

### `MAX_REMINDED` <Badge type="info" text="const" />

How many times a digest names an open item again (`reminded`).

```ts
const MAX_REMINDED = 2
```

### `MAX_SUBJECT` <Badge type="info" text="const" />

```ts
const MAX_SUBJECT = MAX_RUN_TITLE
```

### `Text` <Badge type="info" text="type" />

```ts
type Text = FlowText;
```

### `DecisionRef` <Badge type="info" text="type" />

```ts
type DecisionRef = { run: string; flow: string; key: string } | { chart: string; step: string } | { space: string; block: string };
```

### `Decision` <Badge type="info" text="interface" />

```ts
interface Decision {
  /** Stable, from its source: `step:<run>:<key>`, `todo:<instance>:<step>`, `block:<space>:<block key>`. */
  id: string;
  kind: DecisionKind;
  /** Absent: the machine scope. */
  space?: string;
  chart?: string;
  /** Words of the chart: the step's title, the todo's title, the block's title. */
  title: Text;
  /** The run's title, one line, 80 characters at most. */
  subject?: string;
  ask: DecisionAsk;
  /** pick: how many items are proposed. */
  count?: number;
  /** todo: what it needs (alta-system-1 §6). */
  needs?: TodoNeed;
  /** A standing agreement may answer it (a review marked `agreeable`). */
  agreeable?: true;
  since: string;
  /** How many digests named it again. */
  reminded: 0 | 1 | 2;
  /** Put aside until then: no reminder before. */
  later?: string;
  /** Where its detail is read and where it is answered. */
  ref: DecisionRef;
}
```

### `Closed` <Badge type="info" text="interface" />

```ts
interface Closed {
  id: string; kind: DecisionKind; space?: string; chart?: string; title: Text; subject?: string;
  outcome: DecisionOutcome;
  by: DecisionBy;
  agreement?: string;
  at: string;
}
```

### `Notify` <Badge type="info" text="interface" />

The budget of messages outside the apps (alta-decisions-0.1 §5), as the queue says it to a page.

```ts
interface Notify {
  perDay: number;
  quiet: string;
  gap: string;
  /** Messages sent today (the owner's day). */
  used: number;
  /** When the next message may leave, when something waits for one. */
  next?: string;
}
```

### `Decisions` <Badge type="info" text="interface" />

```ts
interface Decisions {
  format: typeof DECISIONS_FORMAT;
  at: string;
  target: string;
  open: Decision[];
  closed: Closed[];
  /** How many open items wait for the owner now: those not put aside (no `later`), in all and by space. */
  waiting: Waiting;
  notify: Notify;
}
```

### `Waiting` <Badge type="info" text="interface" />

The open items not put aside, counted by the server when it writes the queue (a page reads them, never counts):
`total` every one, `spaces` those of each space that has one (the machine scope's are in `total` only).

```ts
interface Waiting { total: number; spaces: Record<string, number> }
```

### `waitingOf` <Badge type="info" text="function" />

The `waiting` of a list of open items: those with no `later` (a build drops a `later` that passed).

```ts
function waitingOf(open: readonly Pick<Decision, "space" | "later">[]): Waiting
```

### `AGREEMENT_ID` <Badge type="info" text="const" />

An agreement's id (alta.agreements/0.1).

```ts
const AGREEMENT_ID = /^a_[a-z0-9]{6,16}$/
```

### `QUIET` <Badge type="info" text="const" />

```ts
const QUIET = /^([01][0-9]|2[0-3]):([0-5][0-9])-([01][0-9]|2[0-3]):([0-5][0-9])$/
```

### `GAP` <Badge type="info" text="const" />

```ts
const GAP = /^([1-9][0-9]{0,2})(m|h)$/
```

### `MAX_PER_DAY` <Badge type="info" text="const" />

```ts
const MAX_PER_DAY = 12
```

### `stepDecisionId` <Badge type="info" text="const" />

```ts
const stepDecisionId = (run: string, key: string) => …
```

### `todoDecisionId` <Badge type="info" text="const" />

A todo's id: its instance as RFC 0020 §3 writes it (`<space>/<chart>`, `machine/<chart>`), and its step.

```ts
const todoDecisionId = (space: string | undefined, chart: string, step: string) => …
```

### `blockDecisionId` <Badge type="info" text="const" />

```ts
const blockDecisionId = (space: string, key: string) => …
```

### `parseDecisionId` <Badge type="info" text="function" />

What an id says, or null when it is none of the three shapes.

```ts
function parseDecisionId(id: unknown): { kind: "step"; run: string; key: string } | { kind: "todo"; space?: string; chart: string; step: string } | { kind: "block"; space: string; key: string } | null
```

### `DECISIONS_RULES` <Badge type="info" text="const" />

```ts
const DECISIONS_RULES = ["decisions.format", "decisions.key", "decisions.status", "decisions.id"] as const
```

### `DecisionsRule` <Badge type="info" text="type" />

```ts
type DecisionsRule = (typeof DECISIONS_RULES)[number];
```

### `DecisionsProblem` <Badge type="info" text="interface" />

```ts
interface DecisionsProblem { rule: DecisionsRule; field: string; msg: string }
```

### `formatDecisionsProblem` <Badge type="info" text="const" />

```ts
const formatDecisionsProblem = (p: DecisionsProblem) => …
```

### `isDate` <Badge type="info" text="const" />

```ts
const isDate = (x: unknown): x is string => …
```

### `decisionsProblems` <Badge type="info" text="function" />

Every problem of a queue (empty = valid). The server never serves a queue that has one.

```ts
function decisionsProblems(doc: unknown): DecisionsProblem[]
```

### `checkDecisions` <Badge type="info" text="const" />

The problems of a queue, as `alta lint` and the server say them: "&lt;field&gt;: &lt;message&gt; (&lt;rule&gt;)".

```ts
const checkDecisions = (doc: unknown): string[] => …
```

### `StepSource` <Badge type="info" text="interface" />

A person's step that waits (an `asking` row of the flows API, alta-flow-0.1 §12), with its space and its flow.

```ts
interface StepSource {
  run: string; key: string; flow: string; step: string;
  title: Text; ask: StepAsk;
  runTitle?: string; chart?: string; space?: string;
  /** pick: how many items are proposed. */
  count?: number;
  /** The step is marked `agreeable` in its flow. */
  agreeable?: boolean;
  since: string;
  /** The step waits for a block (`note: "block:<key>"`, RFC 0021 §7): the block's item stands for it. */
  waitsForBlock?: string;
}
```

### `TodoSource` <Badge type="info" text="interface" />

A todo of the machine's document (alta-system-1 §6), with the scope of its release as the document writes it: a
 space id, or `machine` (or absent) for the machine scope.

```ts
interface TodoSource { space?: string; chart: string; step: string; title: Text; needs: TodoNeed }
```

### `BlockSource` <Badge type="info" text="interface" />

A profile block with a proposal, or a confirmed block a document disputes (RFC 0021 §1, §5).

```ts
interface BlockSource { space: string; key: string; title: Text; chart?: string; since: string }
```

### `Settled` <Badge type="info" text="interface" />

What a source says happened to an item since the last build: how and by whom it was answered.

```ts
interface Settled { id: string; outcome: DecisionOutcome; by: DecisionBy; agreement?: string; at: string; /** pick: how many were kept. */ picked?: number }
```

### `DecisionSources` <Badge type="info" text="interface" />

```ts
interface DecisionSources {
  target: string;
  steps: readonly StepSource[];
  todos: readonly TodoSource[];
  blocks: readonly BlockSource[];
  /** The answers given since the last build (an item that left with none is closed by the engine: gone or done). */
  settled?: readonly Settled[];
  /** The budget as it stands (core/decisions/notify.ts `notifyState`). */
  notify: Notify;
}
```

### `DecisionEvent` <Badge type="info" text="interface" />

An event the build says (alta-event-0.1 §2, source `decisions`): the space is the envelope's, never a fact.

```ts
interface DecisionEvent { name: "decision.opened" | "decision.closed"; source: "decisions"; space?: string; data: Record<string, string | number> }
```

### `buildDecisions` <Badge type="info" text="function" />

The queue from its sources (RFC 0022 §2), and the events its changes say. An item keeps its id, its `since`, its
`reminded` and its `later` from one build to the next; a newer proposal of the same block keeps the same item. An
item that left the sources is closed with the answer a source gave (`settled`), else by the engine: `done` for a
todo, `gone` for a step or a block. Closed items stay 7 days, 200 at most, newest first.

```ts
function buildDecisions(sources: DecisionSources, previous: Decisions | null | undefined, now: string): { queue: Decisions; events: DecisionEvent[] }
```

### `decisionQueue` <Badge type="info" text="const" />

The queue from its sources (`buildDecisions` without its events).

```ts
const decisionQueue = (sources: DecisionSources, previous: Decisions | null | undefined, now: string): Decisions => …
```

### `queueOfSpace` <Badge type="info" text="function" />

Only the items of one space (`GET /api/decisions?space=<id>`): the same queue, filtered by the server.

```ts
function queueOfSpace(q: Decisions, space: string): Decisions
```

### `putAside` <Badge type="info" text="function" />

The owner puts an open item aside until `until` (`POST /api/decisions/later`): no reminder before, at most 7 days
ahead. `not-open` for an id the queue does not hold open (404), `bad-date` for a date past or too far (400).

```ts
function putAside(q: Decisions, id: string, until: string, now: string): { queue: Decisions } | { error: "not-open" | "bad-date" }
```
