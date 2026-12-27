---
title: "core/flows/run.ts"
type: "reference"
outline: [2,3]
---

# `core/flows/run.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/flows/run.ts"><code>core/flows/run.ts</code></a> · <code>npm run docs:gen</code></p>

The run of a flow (alta.run/0.1, docs/standards/alta-flow-0.1.md §6): the state of one piece of work going through a flow, and the only rules that move it. Pure: no disk, no clock, no network. Each of the two engines (the local engine of the server and the Inngest runner, RFC 0011) keeps a Run, asks `ready()` what may start, calls `begin()`, does the step its own way, and gives the outcome to `settle()`, so a flow runs the same way on both.

**Standards that cite this file**: [alta.flow/0.1: a flow of work](/reference/advanced/specs/alta-flow-0.1) · [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `RUN_SCHEMA` <Badge type="info" text="const" />

```ts
const RUN_SCHEMA = "alta.run/0.1"
```

### `StepState` <Badge type="info" text="type" />

The state of one instance of a step (one per item when the step has `each`).

```ts
type StepState = "waiting" | "running" | "asking" | "done" | "skipped" | "failed";
```

### `RunState` <Badge type="info" text="type" />

The state of the whole run: `asking` while it waits only for people.

```ts
type RunState = "running" | "asking" | "done" | "failed" | "cancelled";
```

### `RunComment` <Badge type="info" text="interface" />

```ts
interface RunComment { round: number; from: string; text: string; at: string }
```

### `ANSWERED_BY` <Badge type="info" text="const" />

Who answered a human step (closed): the owner's page, the command line, or a standing agreement of the owner. Set
 by the server from where the answer came, never from the answer's body.

```ts
const ANSWERED_BY = ["owner", "cli", "agreement"] as const
```

### `AnsweredBy` <Badge type="info" text="type" />

```ts
type AnsweredBy = (typeof ANSWERED_BY)[number];
```

### `StepRun` <Badge type="info" text="interface" />

```ts
interface StepRun {
  step: string;
  item?: string;
  state: StepState;
  /** 1 the first time; +1 each time a verdict sends the work back to this step. */
  round: number;
  /** Failed tries in this round (retry). */
  tries: number;
  /** How many times the instance began, whatever the round: an engine names each attempt by it (`<key>#<attempt>`). */
  attempt: number;
  /** What the steps that said no wrote, oldest first: the step reads them when it runs again. */
  comments: RunComment[];
  verdict?: "yes" | "no";
  /** A short word from the step (its last line), shown to people. */
  note?: Said;
  error?: Said;
  /** Asking: held until this block of its space holds (`requires.blocks`), not for a person's answer. */
  block?: string;
  /** A pick: how many items the person kept. */
  picked?: number;
  /** Waiting for the agents' account, at its limit, or for its service, out of reach (ISO): the step begins again then at the latest. `error` holds what was said. */
  until?: string;
  /** When the first try of this round that its account's limit, or its service out of reach, cut short began (ISO): what the
   *  step wrote since is kept, and the next try is told of it instead of starting over. */
  cutAt?: string;
  /** The step said it will not do the work (`{"refused":…}`): `error` holds why. Never tried again. */
  refused?: true;
  /** A human step: who answered it (absent: not said, as in a run kept before). */
  by?: AnsweredBy;
  startedAt?: string;
  endedAt?: string;
}
```

### `InputValue` <Badge type="info" text="type" />

What a person gives at start: a path for a file, paths for files, the text, a choice id, choice ids.

```ts
type InputValue = string | string[];
```

### `Run` <Badge type="info" text="interface" />

```ts
interface Run {
  schema: typeof RUN_SCHEMA;
  id: string;
  flow: { id: string; version: string };
  /** A few words given at start ("Fire safety course"), shown instead of the id. */
  title?: string;
  inputs: Record<string, InputValue>;
  state: RunState;
  /** The engine that moves it (`local` or `inngest`): the other engine never touches it. */
  engine?: string;
  steps: Record<string, StepRun>;
  /** The lists its steps wrote, by name (the flow's `each` on a name a step writes): the items the steps of each one
   *  run for, in the order written. A name is absent until its step is done. */
  lists?: Record<string, ListItem[]>;
  /** The skills the engine kept when the run ended done (the flow's `skills`): the name written, the skill's name in
   *  the machine's store and the revision it became. */
  skills?: KeptSkill[];
  /** The event that started it, when no person did (the flow's `on`): its name, its id, and how many runs deep. */
  cause?: RunCause;
  /** The space of the instance whose flow it is (RFC 0020 §7); absent: the machine scope. */
  space?: string;
  /** Why it failed. */
  error?: Said;
  /** The step instance `error` comes from; absent when no step failed (the engine stopped, a skill was not kept). */
  failedStep?: string;
  startedAt: string;
  endedAt?: string;
}
```

### `KeptSkill` <Badge type="info" text="interface" />

```ts
interface KeptSkill { name: string; skill: string; revision: number }
```

### `Kept` <Badge type="info" text="type" />

What keeping one skill folder gave (server/skills/store.mjs `keepSkill`).

```ts
type Kept = { name: string } & ({ ok: true; slug: string; revision: number } | { ok: false; error: string });
```

### `RunCause` <Badge type="info" text="interface" />

```ts
interface RunCause { event: string; id: string; depth: number; /** How many events started it together (a trigger's `batch`), when more than one. */ events?: number }
```

### `Outcome` <Badge type="info" text="type" />

What doing a step gave. A step with a verdict says yes or no; a no carries the comment sent back. A failure that
 trying again cannot fix (a missing secret, a missing file of the flow) is `final`: no retry. A step that says it will
 not do the work is `refused`: no retry either, and the run says so. `until`: the account the step thinks with is at its
 limit, or its service cannot be reached: when to begin again (ISO). Nothing of the work went wrong, so it is not a
 failed try: the step begins again at that time.

```ts
type Outcome =
  | { ok: true; verdict?: "yes" | "no"; comment?: string; note?: Said; by?: string; picked?: number;
      /** The lists the step wrote, by name (the `items.json` of each folder), read by the engine once the step ended. */
      items?: Record<string, ListItem[]> }
  | { ok: false; error: Said; final?: boolean; refused?: boolean; until?: string };
```

### `RUN_ID` <Badge type="info" text="const" />

```ts
const RUN_ID = /^[a-z0-9][a-z0-9-]{5,63}$/
```

### `MAX_RUN_TITLE` <Badge type="info" text="const" />

```ts
const MAX_RUN_TITLE = 80
```

### `keyOf` <Badge type="info" text="const" />

```ts
const keyOf = (step: string, item?: string) => …
```

### `checkInputs` <Badge type="info" text="function" />

Problems of the inputs given to start a run (empty = it can start).

```ts
function checkInputs(flow: Flow, inputs: Record<string, unknown>): string[]
```

### `fromEvent` <Badge type="info" text="function" />

What an event starts (alta-flow-0.1 §3.1): the inputs of the run the trigger `t` of `flow` starts for an event that
holds `data`, or why it starts none. An event born in a run of this same flow never starts it again, and a chain of
runs that start one another stops at MAX_EVENT_DEPTH.

```ts
function fromEvent(flow: Flow, t: FlowTrigger, data: Record<string, unknown>): { inputs: Record<string, InputValue>; depth: number; events: number } | { skip: string }
```

### `fromEvents` <Badge type="info" text="function" />

The same for the events of a batch (the trigger's `batch`): one run for those that may start it. An input that
takes several values (`files`, `choices`) gets the fact of every event, each value once, in the order they came;
an input that takes one gets the first event's.

```ts
function fromEvents(flow: Flow, t: FlowTrigger, all: Record<string, unknown>[]): { inputs: Record<string, InputValue>; depth: number; events: number } | { skip: string }
```

### `itemsOf` <Badge type="info" text="function" />

The items a step runs for: one per chosen item when it has `each`, else one instance.

```ts
function itemsOf(flow: Flow, run: Pick<Run, "inputs" | "lists">, step: FlowStep): (string | undefined)[]
```

### `titleProblem` <Badge type="info" text="function" />

Why a run's title cannot be kept (null: it can, or there is none): one line, at most 80 characters.

```ts
function titleProblem(title: unknown): string | null
```

### `startRun` <Badge type="info" text="function" />

A new run: every instance waiting, or skipped when its `when` does not hold. `title`: a few words shown instead of the id.

```ts
function startRun(flow: Flow, id: string, inputs: Record<string, InputValue>, now: string, opts: { title?: string; cause?: RunCause; space?: string } = {}): Run
```

### `depsOf` <Badge type="info" text="function" />

The instances an instance waits for: per item when both steps run per the same input; all of them for a join.

```ts
function depsOf(flow: Flow, run: Run, key: string): string[]
```

### `isLost` <Badge type="info" text="function" />

An instance that will never be done unless the run is taken up again: it failed, or it waits for one that did.

```ts
function isLost(flow: Flow, run: Run, key: string): boolean
```

### `leftOut` <Badge type="info" text="function" />

The items an instance goes without: those of its `partial` join, or of one before it, whose steps failed. Item → why
(the error of the step that failed). Empty for a run where nothing failed.

```ts
function leftOut(flow: Flow, run: Run, key: string): Record<string, string>
```

### `ready` <Badge type="info" text="function" />

The instances that may start now, in the flow's order.

```ts
function ready(flow: Flow, run: Run): string[]
```

### `begin` <Badge type="info" text="function" />

An instance starts: `running` for an agent or a script, `asking` for a person.

```ts
function begin(flow: Flow, run: Run, key: string, now: string): Run
```

### `sooner` <Badge type="info" text="const" />

An account at its limit is asked again before the end it announced: a limit may be lifted early. After an eighth of the
 time left, ten minutes at least and two hours at most.

```ts
const sooner = (ms: number) => …
```

### `retryAfter` <Badge type="info" text="function" />

How long to wait before the next try of a step that failed and may retry, or whose account is at its limit, in ms from
 its end; null when it may not.

```ts
function retryAfter(flow: Flow, run: Run, key: string): number | null
```

### `descendants` <Badge type="info" text="function" />

Every step that comes after `id`, transitively.

```ts
function descendants(flow: Flow, id: string): Set<string>
```

### `settle` <Badge type="info" text="function" />

The outcome of an instance. A failure is tried again while the step's `retry` allows, then the instance fails: what
waits for it stays waiting, everything else goes on (another item, another branch), and the run fails once nothing
else can move. A no from a step with a verdict sends the work back: the step `back` (same item) runs again, one round
more, with the comment; it and everything after it go back to waiting. After `max` rounds without a yes, the instance
fails the same way. An outcome for an
instance that is no longer running or asking (it was sent back meanwhile), or for a run that ended (a step stopped
by a cancel ends in an error: the run stays cancelled), is ignored.

```ts
function settle(flow: Flow, run: Run, key: string, outcome: Outcome, now: string): Run
```

### `askedAgain` <Badge type="info" text="function" />

Is this instance asked again after a no? It was sent back itself, or a person's no is behind the work it is about (a
comment on a step before it). A standing agreement never answers it (alta-decisions-0.1 §3).

```ts
function askedAgain(flow: Flow, run: Run, key: string): boolean
```

### `cancel` <Badge type="info" text="function" />

The person stops a run.

```ts
function cancel(run: Run, now: string): Run
```

### `retryProblem` <Badge type="info" text="function" />

Why a run cannot be taken up again now (null: it can). A failed run can; so can a run that waits for people while one
of its instances failed (a language that failed is taken up again while the others wait for their review). A run
with steps still running is taken up once they end; a cancelled or done run never.

```ts
function retryProblem(run: Run): string | null
```

### `retryRun` <Badge type="info" text="function" />

A run goes on from where it failed (alta-flow §6): each failed instance, and in a run that failed each one stopped
while it ran, waits again with its tries back to 0; what was done stays done and is not paid again, and what waits
for a person still waits. A run `retryProblem` refuses is left as it is.

```ts
function retryRun(flow: Flow, run: Run): Run
```

### `delivered` <Badge type="info" text="function" />

A run that ended done, once the engine tried to keep the skills its flow names: with them, or failed when one could
not be kept (nothing of the steps is lost: the run's folder still holds what they wrote).

```ts
function delivered(run: Run, kept: Kept[], now: string): Run
```

### `runError` <Badge type="info" text="function" />

Why a run failed, with the step instance it comes from ("translate@en: overloaded"): the line of a log or an event.

```ts
function runError(run: Run): Said | undefined
```

### `stop` <Badge type="info" text="function" />

The engine itself cannot go on (what moves the run failed for good): the run ends failed, with what the engine says.

```ts
function stop(run: Run, error: string, now: string): Run
```

### `StepIO` <Badge type="info" text="interface" />

```ts
interface StepIO {
  /** Each name the step reads → a path (an input file or text, or the folder a step wrote), or one per item for a join. */
  reads: Record<string, string | string[] | Record<string, string>>;
  /** Each name the step writes → the folder it writes in, relative to the run's folder. */
  writes: Record<string, string>;
}
```

### `ioOf` <Badge type="info" text="function" />

What an instance reads and where it writes, relative to the run's folder (inputs are given as they are).

```ts
function ioOf(flow: Flow, run: Run, key: string): StepIO
```

### `scriptInput` <Badge type="info" text="function" />

What a script gets on its standard input, as JSON (alta-flow §5.2). Paths are absolute under `dir`.

```ts
function scriptInput(flow: Flow, run: Run, key: string, dir: string)
```

### `MAX_LISTED` <Badge type="info" text="const" />

The most files listed under one folder an agent reads (alta-flow §5.1).

```ts
const MAX_LISTED = 50
```

### `agentMessage` <Badge type="info" text="function" />

The message an agent gets for an instance (alta-flow §5.1): its brief, then what it reads and writes, then the comments.
 `filesIn(folder)`: the files in a folder it reads, relative names, at send time (null: not a folder, shown as is);
 `filesIn(folder, since)`: those written since.

```ts
function agentMessage(flow: Flow, run: Run, key: string, dir: string, brief: string, filesIn?: (folder: string, since?: string) => string[] | null): string
```

### `parseAnswer` <Badge type="info" text="function" />

The outcome in the last line of an agent's answer or a script's output: `{"verdict":…,"comment":…,"note":…}`, or
 `{"refused":…}` when it will not do the work (alta-flow §5.3).

```ts
function parseAnswer(text: string, wantsVerdict: boolean): Outcome
```

### `sessionOf` <Badge type="info" text="function" />

The agent session an instance's message goes to (alta-flow §5.1): one of its own for each run, instance, round and
attempt, so that no step reads what another step, another run or an earlier attempt said to the same agent, and two
instances sent at once never share a session. Deterministic: an engine that replays a step sends it to the same one.

```ts
function sessionOf(run: Run, key: string): string
```

### `heldForBlocks` <Badge type="info" text="const" />

Is this instance held for blocks of its space (asking, with its `block`), not for a person's answer?

```ts
const heldForBlocks = (r: StepRun | undefined): boolean => …
```

### `stepRequires` <Badge type="info" text="const" />

The blocks a step requires (`requires.blocks`), or undefined.

```ts
const stepRequires = (flow: Flow, key: string, run: Run): Readonly<Record<string, "proposed" | "confirmed">> | undefined => …
```

### `holdForBlocks` <Badge type="info" text="function" />

A waiting instance whose step requires blocks that do not hold (`waiting`: their names, in the requirement's order)
is held instead of begun: `asking`, with `block: "<first name>"`, as a step that waits for the owner. Nothing
else changes: no attempt is counted, nothing is sent.

```ts
function holdForBlocks(flow: Flow, run: Run, key: string, waiting: readonly string[], now: string): Run
```

### `releaseBlocks` <Badge type="info" text="function" />

A held instance whose blocks now hold waits again, to begin as any other (its `block` taken away).

```ts
function releaseBlocks(flow: Flow, run: Run, key: string): Run
```
