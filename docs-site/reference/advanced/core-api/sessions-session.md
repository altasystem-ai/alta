---
title: "core/sessions/session.ts"
type: "reference"
outline: [2,3]
---

# `core/sessions/session.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/sessions/session.ts"><code>core/sessions/session.ts</code></a> · <code>npm run docs:gen</code></p>

Sessions (RFC "Sessions": the session verbs of alta-runtime §3.5, the routes /api/sessions of runs-routes-checks). A session is a conversation with one agent that the runtime keeps. The runtime layer speaks ACP (Agent Client Protocol): an adapter hands the server ACP's own `session/update` payloads and permission requests, and this file turns them into what a page reads (items, a plan, an ask, modes). Pure: no disk, no clock of its own, no network. The protocol names no app.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `Text` <Badge type="info" text="type" />

A text of an interface: one string, or English and French.

```ts
type Text = string | { en: string; fr: string };
```

### `AgentRef` <Badge type="info" text="interface" />

An agent of an instance of a space; `main` for the machine's main agent.

```ts
interface AgentRef { chart: string; agent: string; title: Text }
```

### `SessionRow` <Badge type="info" text="interface" />

One session in a list. `state` only for a session the server holds open: a turn runs, or an ask waits.

```ts
interface SessionRow {
  id: string;
  space: string;
  agent: AgentRef;
  title: string;
  at: string;
  project?: { id: string; title: string };
  state?: "running" | "waiting";
  git?: { branch: string; added: number; removed: number };
}
```

### `STEP_TOOLS` <Badge type="info" text="const" />

```ts
const STEP_TOOLS = ["read", "edit", "execute", "search", "fetch", "think", "other"] as const
```

### `StepTool` <Badge type="info" text="type" />

```ts
type StepTool = (typeof STEP_TOOLS)[number];
```

### `STEP_STATUSES` <Badge type="info" text="const" />

```ts
const STEP_STATUSES = ["pending", "running", "done", "failed"] as const
```

### `StepStatus` <Badge type="info" text="type" />

```ts
type StepStatus = (typeof STEP_STATUSES)[number];
```

### `Item` <Badge type="info" text="type" />

What a session holds, in order: the owner's words, the agent's words, the agent's steps (ACP tool calls).

```ts
type Item =
  | { kind: "owner"; id: string; at: string; text: string }
  | { kind: "agent"; id: string; at: string; text: string }
  | { kind: "step"; id: string; at: string; title: string; status: StepStatus; tool?: StepTool; paths?: string[] };
```

### `PLAN_STATUSES` <Badge type="info" text="const" />

```ts
const PLAN_STATUSES = ["pending", "running", "done"] as const
```

### `PlanEntry` <Badge type="info" text="interface" />

One entry of the agent's plan (ACP `plan`).

```ts
interface PlanEntry { title: string; status: (typeof PLAN_STATUSES)[number] }
```

### `ASK_KINDS` <Badge type="info" text="const" />

```ts
const ASK_KINDS = ["allow", "allow-always", "reject", "reject-always"] as const
```

### `AskKind` <Badge type="info" text="type" />

```ts
type AskKind = (typeof ASK_KINDS)[number];
```

### `Ask` <Badge type="info" text="interface" />

What the agent asks the owner before it acts (ACP `session/request_permission`); `title`: the whole of it, plain text of one or more lines.

```ts
interface Ask { id: string; title: string; step?: string; options: { id: string; label: string; kind: AskKind }[] }
```

### `Modes` <Badge type="info" text="interface" />

The modes of a session (ACP session modes).

```ts
interface Modes { current: string; available: { id: string; title: string }[] }
```

### `RuntimeSession` <Badge type="info" text="interface" />

A session as an adapter's `session.list` names it (alta-runtime §3.5).

```ts
interface RuntimeSession {
  id: string; agent?: string; title?: string; at?: string; cwd?: string;
  /** Opened by `send` with a `session` (a flow's step, a turn of a thread): the agents' work, no conversation with the owner. */
  work?: true;
}
```

### `MAX_SESSION_TEXT` <Badge type="info" text="const" />

The most characters of one text sent to an agent (the verb `send` has the same).

```ts
const MAX_SESSION_TEXT = 16000
```

### `MAX_ITEMS` <Badge type="info" text="const" />

The most items one session keeps in memory, and the most characters of one item's text.

```ts
const MAX_ITEMS = 2000
```

### `MAX_ITEM_TEXT` <Badge type="info" text="const" />

```ts
const MAX_ITEM_TEXT = 200_000
```

### `MAX_TITLE` <Badge type="info" text="const" />

```ts
const MAX_TITLE = 200
```

### `MAX_ASK_TEXT` <Badge type="info" text="const" />

The most characters of what an ask says: a yes is given to all of it, so it is never cut without a sign.

```ts
const MAX_ASK_TEXT = 20_000
```

### `MAX_PLAN` <Badge type="info" text="const" />

```ts
const MAX_PLAN = 100
```

### `MAX_OPTIONS` <Badge type="info" text="const" />

```ts
const MAX_OPTIONS = 8
```

### `MAX_PATHS` <Badge type="info" text="const" />

```ts
const MAX_PATHS = 20
```

### `MAX_PATCH_BYTES` <Badge type="info" text="const" />

The most bytes of one file's patch (GET …/changes?file=).

```ts
const MAX_PATCH_BYTES = 200 * 1024
```

### `MAX_RUNTIME_SESSION_ID` <Badge type="info" text="const" />

The most characters of a runtime's own session id.

```ts
const MAX_RUNTIME_SESSION_ID = 300
```

### `SESSION_VERBS` <Badge type="info" text="const" />

The session verbs of an adapter (alta-runtime §3.5): all of them, or none.

```ts
const SESSION_VERBS = ["session.list", "session.new", "session.load", "session.prompt", "session.mode", "session.cancel", "session.close"] as const
```

### `oneLine` <Badge type="info" text="const" />

One line: control characters and line breaks become spaces, cut at `max`.

```ts
const oneLine = (x: unknown, max = MAX_TITLE): string => …
```

### `MAX_SESSION_CONTEXT` <Badge type="info" text="const" />

The most characters of the context given with a turn (the verb `session.prompt`, `context`).

```ts
const MAX_SESSION_CONTEXT = 16000
```

### `CONTEXT_OPEN` <Badge type="info" text="const" />

```ts
const CONTEXT_OPEN = "<session-context>"
```

### `CONTEXT_CLOSE` <Badge type="info" text="const" />

```ts
const CONTEXT_CLOSE = "</session-context>"
```

### `framedContext` <Badge type="info" text="const" />

A context as an adapter hands it to a runtime that takes one text per turn: framed, before the owner's words. The
frame's own closing word is taken out of the context, so that the frame ends where the server ended it.

```ts
const framedContext = (context: string): string => …
```

### `withoutContext` <Badge type="info" text="function" />

An owner's text as the runtime replays it, without the framed contexts. One can also stand inside it: a runtime gives
two texts with no answer between them (a turn that failed, then the next) as one.

```ts
function withoutContext(text: string): string
```

### `sessionId` <Badge type="info" text="function" />

The id a route names a session by: the runtime's own session id in base64url, so any id a runtime gives (colons,
slashes) is URL-safe, stable, and needs no table on the server.

```ts
function sessionId(runtimeSession: string): string
```

### `runtimeSessionOf` <Badge type="info" text="function" />

The runtime's session id a route id names, or null when it is not one `sessionId` wrote.

```ts
function runtimeSessionOf(id: unknown): string | null
```

### `titleOfText` <Badge type="info" text="function" />

The title of a session that has none of the runtime's: the first words of the owner's first text.

```ts
function titleOfText(text: unknown): string
```

### `modesOf` <Badge type="info" text="function" />

The modes of an ACP `SessionModeState` (`{ currentModeId, availableModes }`), or undefined when it has none.

```ts
function modesOf(state: unknown): Modes | undefined
```

### `planOf` <Badge type="info" text="function" />

The plan of an ACP `plan` update.

```ts
function planOf(update: unknown): PlanEntry[]
```

### `shownPath` <Badge type="info" text="function" />

A path of a step as a page shows it: relative to the session's folder when inside it, `~/…` under the home.

```ts
function shownPath(path: unknown, { cwd, home }: { cwd?: string; home?: string } = {}): string | null
```

### `stepId` <Badge type="info" text="const" />

The step id of an ACP tool call.

```ts
const stepId = (toolCallId: unknown): string => …
```

### `Shown` <Badge type="info" text="interface" />

What a held session shows: its items in order, the agent's plan, its modes, its title when the runtime says one.

```ts
interface Shown {
  items: Item[];
  plan?: PlanEntry[];
  modes?: Modes;
  title?: string;
  at?: string;
  /** How many owner and agent items were made (their ids are `m<n>`). */
  n: number;
  /** The item text chunks are appended to now: `{ kind, id }`, or null between messages. */
  open: { kind: "owner" | "agent" | "think"; id: string; message?: string } | null;
}
```

### `emptyShown` <Badge type="info" text="const" />

```ts
const emptyShown = (): Shown => …
```

### `Change` <Badge type="info" text="type" />

What one update changed, for the events of a page: the `data` of each event, in order.

```ts
type Change =
  | { event: "item"; item: Item }
  | { event: "delta"; id: string; text: string }
  | { event: "plan"; plan: PlanEntry[] }
  | { event: "modes"; modes: Modes }
  | { event: "title"; title: string };
```

### `ReduceOptions` <Badge type="info" text="interface" />

```ts
interface ReduceOptions {
  /** ISO time given to a new item. */
  at: string;
  /** The session's folder and the owner's home, to shorten a step's paths. */
  cwd?: string;
  home?: string;
  /** A turn this server sent runs: the runtime's echo of the owner's own words is not a new item. */
  live?: boolean;
}
```

### `closeOpen` <Badge type="info" text="function" />

Closes the item chunks went to: a thought that was running is done.

```ts
function closeOpen(s: Shown): Change[]
```

### `reduceUpdate` <Badge type="info" text="function" />

One ACP `session/update` payload (its `update` object) applied to what a session shows. Returns what changed, for a
page's events. An update this contract has no word for (usage, commands, config options) changes nothing.

```ts
function reduceUpdate(s: Shown, update: unknown, o: ReduceOptions): Change[]
```

### `ownerItem` <Badge type="info" text="function" />

The owner's own text of a turn this server sends: a new owner item.

```ts
function ownerItem(s: Shown, text: string, at: string): Change[]
```

### `endTurn` <Badge type="info" text="function" />

The end of a turn: the open item is closed, and a step still pending or running is failed when the turn did not
end well (cancelled, an error), since nothing will say its end.

```ts
function endTurn(s: Shown, ok: boolean): Change[]
```

### `askOf` <Badge type="info" text="function" />

The ask of an ACP permission request (`{ toolCall, options }`), or null when it offers nothing to choose.

```ts
function askOf(id: string, request: unknown): Ask | null
```

### `rowProblems` <Badge type="info" text="function" />

The problems of a session row (empty: it is one).

```ts
function rowProblems(r: unknown, at = "session"): string[]
```

### `itemProblems` <Badge type="info" text="function" />

The problems of an item.

```ts
function itemProblems(i: unknown, at = "item"): string[]
```

### `checkSessionsDemo` <Badge type="info" text="function" />

The problems of the demo's sessions file (`content/demo/sessions.demo.json`): `{ space, sessions: [{ session, items,
plan?, ask?, modes?, changes? }] }`, each part in the shape the routes answer.

```ts
function checkSessionsDemo(doc: unknown): string[]
```
