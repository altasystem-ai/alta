---
title: "core/flows/flow.ts"
type: "reference"
outline: [2,3]
---

# `core/flows/flow.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/flows/flow.ts"><code>core/flows/flow.ts</code></a> · <code>npm run docs:gen</code></p>

alta.flow/0.1: a flow of work (docs/standards/alta-flow-0.1.md). A flow says how one piece of work (a course, a video, a report) goes from its inputs to its outputs: the steps, who does each one (an agent of a chart, or a person), what each step reads and writes, where a person or a checking agent says yes or no, and where a "no" sends the work back. It names no runtime and no engine: the agents run on the runtime their chart is bound to (alta-runtime-0.1), and the flow runs on any engine that follows the run rules of core/flows/run.ts (the local engine of the server, Inngest, ...). A flow is data: nothing in it is run as code, there is no templating.

**Standards that cite this file**: [alta.flow/0.1: a flow of work](/reference/advanced/specs/alta-flow-0.1) · [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `FLOW_SCHEMA` <Badge type="info" text="const" />

```ts
const FLOW_SCHEMA = "alta.flow/0.1"
```

### `FlowText` <Badge type="info" text="type" />

```ts
type FlowText = { en: string; fr?: string; [lang: string]: string | undefined };
```

### `INPUT_KINDS` <Badge type="info" text="const" />

What a person gives to start a run (closed).

```ts
const INPUT_KINDS = ["file", "files", "text", "choice", "choices"] as const
```

### `InputKind` <Badge type="info" text="type" />

```ts
type InputKind = (typeof INPUT_KINDS)[number];
```

### `FlowChoice` <Badge type="info" text="interface" />

```ts
interface FlowChoice { id: string; label: FlowText }
```

### `FlowInput` <Badge type="info" text="interface" />

```ts
interface FlowInput {
  kind: InputKind;
  label: FlowText;
  hint?: FlowText;
  /** Default true. An input left out is "absent" for a step's `when`. */
  required?: boolean;
  /** file, files: the file extensions accepted, lower case, without the dot. */
  accept?: string[];
  /** choice, choices: the closed list. */
  choices?: FlowChoice[];
}
```

### `STEP_BY` <Badge type="info" text="const" />

Who does a step (closed): an agent of the chart (it thinks with a mind: the LLM steps), a script of the flow's
 folder (code, and the calls to online services), or a person.

```ts
const STEP_BY = ["agent", "script", "human"] as const
```

### `StepBy` <Badge type="info" text="type" />

```ts
type StepBy = (typeof STEP_BY)[number];
```

### `STEP_ASKS` <Badge type="info" text="const" />

What a person is asked at a human step (closed).

```ts
const STEP_ASKS = ["review", "files", "text", "pick"] as const
```

### `StepAsk` <Badge type="info" text="type" />

```ts
type StepAsk = (typeof STEP_ASKS)[number];
```

### `SCRIPT_RUNNERS` <Badge type="info" text="const" />

How a script is started (closed), from the extension of its file: `.mjs`/`.js` node, `.py` python3, `.sh` sh.

```ts
const SCRIPT_RUNNERS: Record<string, string>
```

### `STEP_SPENDS` <Badge type="info" text="const" />

What a step may cost (closed): nothing, a model call, a paid online service.

```ts
const STEP_SPENDS = ["none", "model", "service"] as const
```

### `StepSpends` <Badge type="info" text="type" />

```ts
type StepSpends = (typeof STEP_SPENDS)[number];
```

### `StepEmit` <Badge type="info" text="interface" />

An event a step says when it is done. A fact is written in the flow, or taken from an input of the run.

```ts
interface StepEmit { event: string; data?: Record<string, EventValue | { from: string }> }
```

### `MAX_EMITS` <Badge type="info" text="const" />

```ts
const MAX_EMITS = 4
```

### `LIST_FILE` <Badge type="info" text="const" />

A list a step writes for the steps that run once per item of it (`each`): the file `items.json` of its folder.

```ts
const LIST_FILE = "items.json"
```

### `MAX_LIST_ITEMS` <Badge type="info" text="const" />

```ts
const MAX_LIST_ITEMS = 100
```

### `MAX_ITEM_TITLE` <Badge type="info" text="const" />

```ts
const MAX_ITEM_TITLE = 120
```

### `ListItem` <Badge type="info" text="interface" />

```ts
interface ListItem { id: string; title?: string; file?: string }
```

### `isListFile` <Badge type="info" text="const" />

A file of the list's folder an item names: a relative path inside the folder, no `..`, no absolute path, no dot folder.

```ts
const isListFile = (p: unknown) => …
```

### `listItems` <Badge type="info" text="function" />

The items of a list as its step wrote them (`{ "items": [{ "id", "title"?, "file"? }] }`), or why they are not a
list: each id a name (it is a folder's name in the run), each once, 100 at most; `file` a relative path of the
folder. No item is a list too: its steps do not run. A pick (`ask: "pick"`, alta-flow §5.4) reads the same file with
its own bounds on top: 1 to 50 items, each with a title (`itemsProblems`).

```ts
function listItems(doc: unknown): { items: ListItem[] } | { problem: string }
```

### `listsOf` <Badge type="info" text="function" />

The names a flow's steps write as lists: those a step's `each` names, with the step that writes each one.

```ts
function listsOf(flow: Pick<Flow, "inputs" | "steps">): Map<string, string>
```

### `FlowStep` <Badge type="info" text="interface" />

```ts
interface FlowStep {
  id: string;
  title: FlowText;
  by: StepBy;
  /** by agent: the id of an agent of the flow's chart. */
  agent?: string;
  /** by script: the program, a file of the flow's folder (`scripts/<name>.mjs|.js|.py|.sh`). */
  run?: string;
  /** by script or agent: the online service it calls, an id of the flow's `services`. */
  service?: string;
  /** by script or agent: how many times a failed run is tried again before the step fails, and how long to wait between. */
  retry?: { times: number; wait?: string };
  /** by human: what the person is asked. */
  ask?: StepAsk;
  /** ask pick: the name an earlier step writes, whose folder holds `items.json`, the items the person keeps some of. */
  items?: string;
  /** ask pick: how many items may be kept (default min 0, max all). */
  pick?: { min?: number; max?: number };
  /** ask review: a standing agreement of the owner may answer it yes (decisions, alta-decisions-0.1 §3). */
  agreeable?: true;
  /** The events the engine says when the step is done (alta-event-0.1): a chart's or a `custom.` one, with its facts. */
  emits?: StepEmit[];
  /** by human: who is asked ("the client"). Shown to people only; the engine never reads it. */
  to?: FlowText;
  /** The instructions, a Markdown file of the flow's folder (`briefs/<step>.md`), given to the agent or shown to the person. */
  brief?: string;
  /** Steps that must be done (or skipped) first. */
  after?: string[];
  /** One instance of the step per item: of an input of kind `choices` (one per language, say), or of a list an
   *  earlier step writes (a name of its `writes`, whose folder holds `items.json`: one per book found, say). */
  each?: string;
  /** The step exists only when this input was given, or only when it was left out. */
  when?: { input: string; is: "given" | "absent" };
  /** A join (no `each`, after steps that run per item): an item whose steps failed for good is left out, and the step
   *  goes on with the others; at least one is needed. Without it, one item that fails holds the join back. */
  partial?: true;
  /** Names of what the step reads: inputs, or what an earlier step writes. */
  reads?: string[];
  /** Names of what the step writes; each name is written by one step only. */
  writes?: string[];
  /** The step says yes or no. On no, the step `back` runs again with the comment, then everything after it; at most `max` rounds (default 3). */
  verdict?: { back: string; max?: number };
  /** by agent: what the runtime must offer (alta-runtime §2.1). */
  needs?: string[];
  /** by agent: the Alta tools the agent must be allowed for this step (alta-runtime §6). */
  tools?: string[];
  spends?: StepSpends;
  /** How long the step may take before it fails (agent) or reminds (human): `30m`, `2h`, `7d`. */
  timeout?: string;
  /** by agent: the blocks of the space's profile that must hold before the step starts; else it waits (alta-knowledge-0.1 §7). */
  requires?: FlowRequires;
  /** by agent: the one phone the agent drives during the step, through the engine's guards (RFC 0036). */
  phone?: FlowPhone;
}
```

### `FlowRequires` <Badge type="info" text="interface" />

What must hold before a flow or a step starts (alta-knowledge-0.1 §7): blocks of the space's profile, each at least proposed or confirmed.

```ts
interface FlowRequires { blocks: Record<string, "proposed" | "confirmed"> }
```

### `MAX_REQUIRED_BLOCKS` <Badge type="info" text="const" />

The most blocks a flow or a step requires.

```ts
const MAX_REQUIRED_BLOCKS = 8
```

### `REQUIRED_BLOCK` <Badge type="info" text="const" />

A block a flow names: its id, or `<chart id>/<id>` for a block of one chart (a block's key, alta-knowledge-0.1 §1).

```ts
const REQUIRED_BLOCK = BLOCK_KEY
```

### `FlowService` <Badge type="info" text="interface" />

An online service a step calls: what leaves the machine, and the secret it needs (read from the owner's store).

```ts
interface FlowService {
  id: string;
  title: FlowText;
  /** The hosts it talks to (no scheme, no path). */
  hosts: string[];
  /** What leaves the machine (closed, alta-chart §8): `prompts`, `files`, `messages`, `media`. */
  data: string[];
  /** The name of the secret the step gets in its environment (`HEYGEN_API_KEY`); never written in the flow. */
  secret?: string;
  spends?: StepSpends;
  /** How many steps may call the service at the same time, over every run of the flow on this machine. */
  limit?: { atOnce: number };
}
```

### `FlowTrigger` <Badge type="info" text="interface" />

An event that starts a run of the flow by itself (alta-event-0.1), on an engine that can (`start.event`).

```ts
interface FlowTrigger {
  /** The event's name: one of the catalog, `custom.<name>`, or a chart's `chart.<chart id>.<name>`. This or `schedule`. */
  event?: string;
  /** A time instead of an event: five cron fields (minute hour day month weekday), `0 8 * * 1-5`. */
  schedule?: string;
  /** The time zone of `schedule` (an IANA name, `Europe/Paris`); the engine's own without it. */
  tz?: string;
  /** Only an event that holds these facts, each one equal. */
  when?: Record<string, EventValue>;
  /** What the run starts with, per input: a value written here, or `{ from }` a fact of the event. */
  inputs?: Record<string, string | string[] | { from: string }>;
  /** One run for several events: the run starts once `max` events came, or `wait` after the first one. */
  batch?: { max: number; wait: string };
  /** One run once no such event came for this long, with the last event's facts: 1s to 7d. Never with `batch`. */
  quiet?: string;
  /** At most `runs` starts per `per`. `over`: the events beyond wait their turn (`wait`, the default) or start nothing (`drop`). */
  limit?: { runs: number; per: string; over?: "wait" | "drop" };
  /** A fact of the event: each of its values has its own `quiet`, `limit` and `batch` (one per customer, say). */
  key?: string;
}
```

### `LIMIT_OVER` <Badge type="info" text="const" />

How a trigger's `limit` treats the events beyond it (closed).

```ts
const LIMIT_OVER = ["wait", "drop"] as const
```

### `MAX_QUIET_MS` <Badge type="info" text="const" />

```ts
const MAX_QUIET_MS = 7 * 24 * 3600_000
```

### `MAX_LIMIT_RUNS` <Badge type="info" text="const" />

```ts
const MAX_LIMIT_RUNS = 1000
```

### `MAX_LIMIT_PER_MS` <Badge type="info" text="const" />

`limit.per`: up to 7d when the events wait, 24h when they are dropped (what the engines hold).

```ts
const MAX_LIMIT_PER_MS = { wait: 7 * 24 * 3600_000, drop: 24 * 3600_000 } as const
```

### `CRON` <Badge type="info" text="const" />

Five cron fields: minute, hour, day of the month, month, day of the week. Numbers, names, `*`, lists, ranges, steps.

```ts
const CRON = /^(\*|[0-9A-Za-z,\-]+)(\/[0-9]{1,2})?( (\*|[0-9A-Za-z,\-]+)(\/[0-9]{1,2})?){4}$/
```

### `TIME_ZONE` <Badge type="info" text="const" />

```ts
const TIME_ZONE = /^[A-Za-z_]{2,20}(\/[A-Za-z0-9_+\-]{1,30}){0,2}$/
```

### `Flow` <Badge type="info" text="interface" />

```ts
interface Flow {
  schema: typeof FLOW_SCHEMA;
  id: string;
  version: string;
  title: FlowText;
  summary?: FlowText;
  /** The chart whose agents do the agent steps. */
  chart?: string;
  inputs: Record<string, FlowInput>;
  /** The events that start a run without a person. Absent: only a person, or a program of the owner, starts one. */
  on?: FlowTrigger[];
  services?: FlowService[];
  steps: FlowStep[];
  /** What the run delivers: names written by steps. */
  outputs?: string[];
  /** The blocks of the space's profile that must hold for a run to start (alta-knowledge-0.1 §7). */
  requires?: FlowRequires;
  /** Names written by steps that are skill folders (a SKILL.md and its text files): when the run ends done, the
   *  engine keeps each one in the machine's store of skills, as a new revision (alta-skill-0.1). */
  skills?: string[];
}
```

### `FLOW_ID` <Badge type="info" text="const" />

```ts
const FLOW_ID = /^[a-z][a-z0-9-]{1,40}$/
```

### `NAME` <Badge type="info" text="const" />

```ts
const NAME = /^[a-z][a-z0-9-]{0,31}$/
```

### `DURATION` <Badge type="info" text="const" />

```ts
const DURATION = /^([1-9][0-9]{0,3})(s|m|h|d)$/
```

### `BRIEF` <Badge type="info" text="const" />

```ts
const BRIEF = /^[a-z0-9][a-z0-9._/-]{0,120}\.md$/
```

### `MAX_ROUNDS` <Badge type="info" text="const" />

```ts
const MAX_ROUNDS = 10
```

### `DEFAULT_ROUNDS` <Badge type="info" text="const" />

```ts
const DEFAULT_ROUNDS = 3
```

### `MAX_STEPS` <Badge type="info" text="const" />

```ts
const MAX_STEPS = 64
```

### `MAX_RETRIES` <Badge type="info" text="const" />

```ts
const MAX_RETRIES = 5
```

### `MAX_STEP_MS` <Badge type="info" text="const" />

The longest `timeout` and `retry.wait` of a step: 24d (a timer of the engines holds no more).

```ts
const MAX_STEP_MS = 24 * 24 * 3600_000
```

### `SERVICE_DATA` <Badge type="info" text="const" />

```ts
const SERVICE_DATA = ["prompts", "files", "messages", "media"] as const
```

### `SCRIPT` <Badge type="info" text="const" />

```ts
const SCRIPT = /^[a-z0-9][a-z0-9._/-]{0,120}\.(mjs|js|py|sh)$/
```

### `SECRET` <Badge type="info" text="const" />

The name of a secret: an environment variable.

```ts
const SECRET = /^[A-Z][A-Z0-9_]{1,63}$/
```

### `ENGINE_SECRET_PREFIXES` <Badge type="info" text="const" />

The engine's own variables (its token, the host's key, the Inngest keys): a flow never names one as its secret.

```ts
const ENGINE_SECRET_PREFIXES = ["ALTA_", "INNGEST_"] as const
```

### `engineSecret` <Badge type="info" text="const" />

```ts
const engineSecret = (name: string): boolean => …
```

### `MAX_AT_ONCE` <Badge type="info" text="const" />

The most steps a service may let run together (`limit.atOnce`).

```ts
const MAX_AT_ONCE = 64
```

### `MAX_BATCH` <Badge type="info" text="const" />

A batch holds 2 to MAX_BATCH events, and waits MAX_BATCH_WAIT_MS at most for them.

```ts
const MAX_BATCH = 100
```

### `MAX_BATCH_WAIT_MS` <Badge type="info" text="const" />

```ts
const MAX_BATCH_WAIT_MS = 60_000
```

### `MAX_TRIGGERS` <Badge type="info" text="const" />

The most events a flow may start on.

```ts
const MAX_TRIGGERS = 8
```

### `MAX_PICK` <Badge type="info" text="const" />

The most items a pick proposes (its `items.json`), and so the bounds of `pick.min` and `pick.max`.

```ts
const MAX_PICK = 50
```

### `durationMs` <Badge type="info" text="function" />

Milliseconds of a duration (`30m`, `2h`, `7d`), or null.

```ts
function durationMs(d: unknown): number | null
```

### `ancestors` <Badge type="info" text="function" />

Everything the steps of a flow depend on, transitively: `ancestors(flow).get(id)` holds every step before `id`.

```ts
function ancestors(flow: Pick<Flow, "steps">): Map<string, Set<string>>
```

### `spendsService` <Badge type="info" text="function" />

Does this step spend on a paid online service: its own `spends`, or the `spends` of the service it calls?

```ts
function spendsService(flow: Pick<Flow, "services">, s: FlowStep): boolean
```

### `untilNextHuman` <Badge type="info" text="function" />

The steps a run goes on into after `id`, before the next human step: every step after it (transitively, by `after`)
reached without passing through a human step. What a yes to `id` lets happen with no other person asked.

```ts
function untilNextHuman(flow: Pick<Flow, "steps">, id: string): FlowStep[]
```

### `FlowEnv` <Badge type="info" text="interface" />

```ts
interface FlowEnv {
  /** The agents of the flow's chart, by id. Absent: agent ids are not checked (a warning). */
  agents?: readonly string[];
  /** The files of the flow's folder (paths relative to it). Absent: briefs are not checked. */
  files?: readonly string[];
  /** The blocks its chart declares or reads (`requirableBlocks`, core/charts/knowledge.ts). Absent: the blocks of `requires` are not checked. */
  blocks?: readonly string[];
}
```

### `PHONE_TOOLS` <Badge type="info" text="const" />

The tools a step with `phone` is allowed, and only such a step (RFC 0036).

```ts
const PHONE_TOOLS = ["phone.see", "phone.act"] as const
```

### `checkFlow` <Badge type="info" text="function" />

Problems of a flow (empty = valid). Each message ends with its rule id in brackets.

```ts
function checkFlow(f: unknown, env: FlowEnv = {}): string[]
```

### `flowWarnings` <Badge type="info" text="function" />

Warnings of a flow: valid, but probably not what the author meant.

```ts
function flowWarnings(f: Flow, env: FlowEnv = {}): string[]
```

### `serviceLimit` <Badge type="info" text="function" />

How many steps of `service` may run at the same time (its `limit.atOnce`), or null when the flow sets no limit.

```ts
function serviceLimit(flow: Flow, service: string | undefined): number | null
```
