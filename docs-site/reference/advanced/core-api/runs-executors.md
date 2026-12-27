---
title: "core/runs/executors.ts"
type: "reference"
outline: [2,3]
---

# `core/runs/executors.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runs/executors.ts"><code>core/runs/executors.ts</code></a> · <code>npm run docs:gen</code></p>

The closed list of executors (PLAN-V2 §3.3), as the core knows it: steps (`run.do`) and a chart's parts (`do`, and their undo) may only name these. The server's table (server/runs/registry.mjs) is the authority on what is active; tests/runs.test.ts checks that both lists hold the same rows (everything but the file and the lot). Version 0.3 of the steps format widens what a row says: the arguments a step may give (`args`, a closed list of values or the kind of a value), whether the executor shows a plan card (`card`), how it is undone (`undo`), how a secret reaches it (`secret`), whether its card records sound (`capture`), what installs its missing program (`installs`) and whether it reports progress, with its phases (`phases`, core/runs/phases.ts). `executorTableProblems()` keeps those promises coherent (tested on the whole table).

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2) · [Resources: what a step, a choice or an executor needs of the machine](/reference/advanced/specs/resources) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `Capability` <Badge type="info" text="type" />

```ts
type Capability = "ask" | "setup" | "install" | "forge" | "pay" | "repair" | "projects" | "phone-files";
```

### `CAPABILITIES` <Badge type="info" text="const" />

The server capabilities (`--allow-<name>`). `repair` is a machine switch, not an executor's: with it on, the guard
loop may run a repair the owner granted (docs/standards/alta-chart-extensions-0.2.md §13); without it, every repair is asked.

```ts
const CAPABILITIES: readonly Capability[]
```

### `ParamSpec` <Badge type="info" text="type" />

One argument an executor takes from a step's `run.args`:
- a closed list of values (the 0.2 form): the step gives one of them, or a `choice` input whose choices are all in it;
- the kind of a value (0.3): the step gives a literal of that kind, an input of that kind, or an answer
  (never for `secret`: a secret only comes from a `secret` input, and never lands in `args`).

```ts
type ParamSpec = readonly string[] | {
  kind: InputKind;
  /** text: a closed list of words (then it behaves like the list form). */
  values?: readonly string[];
  /** text: longest length (default 200); number: highest value. */
  max?: number;
  /** text: shortest length (default 1); number: lowest value. */
  min?: number;
  /** text: an anchored pattern (`^…$`), 200 characters at most. */
  pattern?: string;
  /** Default true. */
  required?: boolean;
  /**
   * text: free text a person wrote for a program (the request of `project.run`): up to 4000 characters (`PROSE_CAP`),
   * lines allowed, and only a value shaped like a credential is refused, not a word about one.
   */
  prose?: boolean;
};
```

### `SecretVia` <Badge type="info" text="type" />

How a secret reaches the program (AGENTS.md §2), in the order the card offers them.

```ts
type SecretVia = "tool" | "page" | "terminal";
```

### `SECRET_VIAS` <Badge type="info" text="const" />

```ts
const SECRET_VIAS: readonly SecretVia[]
```

### `CONNECTOR_SERVICES` <Badge type="info" text="const" />

What `connector.connect` adds to the Google connection beside mail and calendar: Search Console, or Search Console
and Google Analytics, read only (`alta-google connect --search-console [--analytics]`), or `send`, sending mail from
the account (`--send`, the scope gmail.send). Absent: mail and calendar.

```ts
const CONNECTOR_SERVICES = ["search-console", "search-console-analytics", "send"] as const
```

### `TRANSCRIPTION_PROVIDERS` <Badge type="info" text="const" />

Who transcribes voice notes for `transcription.connect`: a program of this machine (the only one today).

```ts
const TRANSCRIPTION_PROVIDERS = ["local"] as const
```

### `Installs` <Badge type="info" text="type" />

What installs the program an executor needs when the probe says it is missing (the card's "Install it first").

```ts
type Installs =
  | { pkg: string }        // a package of `pkg.install`
  | { pkgArg: string }     // the package named by one of the executor's arguments (each of its values is a package)
  | { workflow: string };
```

### `Phases` <Badge type="info" text="type" />

The phases of an executor: one list, or one per value of one of its closed arguments.

```ts
type Phases = readonly TablePhase[] | { by: string; lists: Readonly<Record<string, readonly TablePhase[]>> };
```

### `LOCKS` <Badge type="info" text="const" />

What a run may hold while it goes (`lock`).

```ts
const LOCKS = ["all", "machine", "runtime", "programs", "project", "none"] as const
```

### `ExecutorInfo` <Badge type="info" text="interface" />

```ts
interface ExecutorInfo {
  id: string;
  cap: Capability | null;
  os: OS[];
  hosted: boolean;
  needs?: Need[];
  /** It only brings files on the machine: a line of a guide's install may start it before its turn (`ahead`, RFC 0072). */
  ahead?: true;
  /** Writes to the runtime or Alta (false: only the engine's own folder, or nothing). */
  writes: boolean;
  /**
   * The arguments a step may give in `run.args`. Absent: the executor's own validation decides at run time
   * (and a step may not feed it a secret). A step that gives another argument or value is refused by `checkGame`.
   */
  args?: Record<string, ParamSpec>;
  /**
   * "plan" (default): a plan card and the owner's agreement. "none": one click, only for an executor that writes
   * nothing (`executorTableProblems` refuses it on a writer).
   */
  card?: "plan" | "none";
  /**
   * How it is undone: by the engine ("auto"), by a command the card shows ("command"), by moving what it created to
   * ~/.local/share/archive/<date>/ ("archive"), or not at all ("none").
   */
  undo?: "auto" | "command" | "archive" | "none";
  /** The ways a secret may reach it. "page" requires an argument of kind `secret`, and only then. */
  secret?: { via: SecretVia[]; last4?: boolean };
  /** The card records sound (local only: needs audio, never hosted). */
  capture?: "audio";
  installs?: Installs;
  /** The executor reports where it is while it runs: one of its `phases`, and how much of it is done. */
  progress?: boolean;
  /**
   * The milestones of its run, in order (core/runs/phases.ts), which the server puts on the plan card: one list, or
   * one per value of a closed argument (`{ by: "part", lists: { machine: […], … } }`). Exactly the executors with
   * `progress` declare them.
   */
  phases?: Phases;
  /**
   * The run asks the owner for something while it goes (POST /api/runs/input): "code", the code a sign-in page
   * shows, typed in the page and handed to the program's standard input as a secret (AGENTS.md §2).
   */
  asks?: "code";
  /**
   * What it needs of the machine (core/platform/resources.ts): a step that runs it shows the reason instead of its
   * "Do it" where the server measured less. Kept equal to the program's own preflight.
   */
  resources?: Resources;
  /**
   * Its work goes on after the run has answered: the result names a job by a random id, whose state (running, done,
   * failed, unknown) is kept on disk (server/lib/jobs.mjs). Needs `progress`.
   */
  job?: boolean;
  /**
   * "auto": it may run under the owner's standing grant, without a plan card each time (a repair of a chart), and, as
   * the part of a missing object, be applied again by the guard (`part.reapply`, `reapplyClass` in
   * core/charts/repairs.ts). Never with a secret, a `sudo` need, or the capabilities `pay` and `forge`; never one that
   * undoes by archiving.
   */
  repair?: "auto";
  /**
   * Whether it reaches the network beyond 127.0.0.1 (docs/standards/alta-chart-extensions-0.2.md §8, "External services and
   * locality"): "install" when it only downloads once, "run" when it talks to an online service each time it is used
   * or so that what it connects works. Absent: it stays on the machine.
   */
  net?: "install" | "run";
  /**
   * The hosts it reaches, the widest list (https implied; one leading "*." allowed). Absent with `net`: the code does
   * not know them (they depend on the agent's model, the module, the provider). Refined by its arguments in
   * core/charts/external.ts (NET_BY_ARG).
   */
  hosts?: readonly string[];
  /**
   * "model": each run spends calls of the model the owner's subscription or key pays for (a coding tool's team started
   * on a request, `project.run`). The card says so; such an executor is never a repair.
   */
  spends?: "model";
  /**
   * What its run holds while it goes (RFC 0033, docs/standards/runs-routes-checks.md "Locks"): only what it changes, so
   * the app does several things at once. Absent ("machine"): the runtime's setup and the machine's programs, and, when
   * its `where` names a space or a project, that target too. "runtime": the runtime's own setup (a channel, an agent, a
   * skill). "programs": the machine's package manager. `{ only: "tool" }`: one thing of its own, the value of that
   * argument (the sign-in of one tool), or that name when no argument has it (the voice). "project": only the project its
   * `where` names (a project's team in its own folder); needs a `project` argument. "all": everything (a clean start).
   * "none": nothing, for an action that writes nothing. A wait for a person never holds any of these (`ctx.person`).
   */
  lock?: (typeof LOCKS)[number] | { only: string };
}
```

### `PKGS` <Badge type="info" text="const" />

Packages `pkg.install` knows (the formula of each lives in its file, server/exec/pkg-install.mjs).

```ts
const PKGS = ["claude", "codex", "antigravity", "ollama", "whisper-cpp", "gogcli", "rmapi", "ffmpeg", "restic", "wacli", "plaud"] as const
```

### `WORKFLOWS` <Badge type="info" text="const" />

The modules a step may install: the module charts of modules/ (modules/&lt;id&gt;/chart.json, kind module; tests/charts.test.ts keeps the two equal).

```ts
const WORKFLOWS = ["ipad", "remarkable", "briefing", "external-drive-ingest", "people-digest", "google", "rhythms", "local-voice", …
```

### `MAIN_NAME_PATTERN` <Badge type="info" text="const" />

The name of the runtime's main agent: letters, digits, spaces and . ' _ - only, 40 characters at most, never starting
 with "-" (an argument of the runtime's command, never read as an option).

```ts
const MAIN_NAME_PATTERN = "^[\\p{L}\\p{N}][\\p{L}\\p{N} .'_-]{0,39}$"
```

### `ALTA_PARTS` <Badge type="info" text="const" />

The eight parts of the Alta install (engine/STEPS.md).

```ts
const ALTA_PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"] as const
```

### `CONFIG_PATHS` <Badge type="info" text="const" />

Runtime settings a step may change (`runtime.config-set`): the `settings` of the runtimes' manifests; never a path that holds a credential.

```ts
const CONFIG_PATHS: readonly string[]
```

### `PANES` <Badge type="info" text="const" />

System Settings panes `mac.open-pane` opens.

```ts
const PANES = ["microphone", "speech", "accessibility", "screen", "notifications", "full-disk", "filevault", "users", "energy", "login-items"] as const
```

### `CHANNELS` <Badge type="info" text="const" />

Chat channels a step may connect (through the bound runtime).

```ts
const CHANNELS = ["telegram", "whatsapp", "slack", "discord"] as const
```

### `ACCOUNT_PROVIDERS` <Badge type="info" text="const" />

The minds whose logins the runtime keeps several of (RFC 0039 §4).

```ts
const ACCOUNT_PROVIDERS = ["claude", "codex", "gemini"] as const
```

### `ACCOUNT_PATTERN` <Badge type="info" text="const" />

An account's id, the runtime's login (core/system/accounts.ts ACCOUNT_ID), and an order of them.

```ts
const ACCOUNT_PATTERN = "^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$"
```

### `ACCOUNT_ORDER_PATTERN` <Badge type="info" text="const" />

```ts
const ACCOUNT_ORDER_PATTERN = "^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}(,[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}){0,7}$"
```

### `EXECUTORS` <Badge type="info" text="const" />

```ts
const EXECUTORS: readonly ExecutorInfo[]
```

### `EXECUTOR_IDS` <Badge type="info" text="const" />

```ts
const EXECUTOR_IDS: readonly string[]
```

### `executorInfo` <Badge type="info" text="const" />

```ts
const executorInfo = (id: string) => …
```

### `executorAccepts` <Badge type="info" text="const" />

```ts
const executorAccepts = (id: string, os: OS) => …
```

### `executorPhases` <Badge type="info" text="function" />

The phases of an executor's run for these arguments (the card's `phases`): its list, or the list of the value its
`by` argument has; a phase about the runtime says the name of `runtime` (its manifest's `title`), else its neutral
title. Undefined for an executor without phases or an argument value without a list.

```ts
function executorPhases(id: string, args: Record<string, unknown> = {}, list: readonly ExecutorInfo[] = EXECUTORS, runtime?: string): CardPhase[] | undefined
```

### `paramValues` <Badge type="info" text="const" />

The closed list of a parameter, if it has one.

```ts
const paramValues = (s: ParamSpec): readonly string[] | undefined => …
```

### `paramKind` <Badge type="info" text="const" />

The kind of a parameter (a closed list is a `choice`).

```ts
const paramKind = (s: ParamSpec): InputKind => …
```

### `paramRequired` <Badge type="info" text="const" />

```ts
const paramRequired = (s: ParamSpec) => …
```

### `executorTableProblems` <Badge type="info" text="function" />

Coherence of the table itself (tested on EXECUTORS; a row that breaks it never ships): a card-less executor writes
nothing; a sound recorder runs only where there is audio, never hosted; the "page" way of a secret exists exactly
when an argument is a `secret`; `installs` names a known package, workflow or argument; an executor that reports
progress declares its phases (and only it), each list with unique ids and a title in English and French. And the
rule `repair.class` on the repair kinds (core/charts/repairs.ts): every kind has a class; a `safe` kind runs an
executor of this table marked `repair: "auto"` that takes no secret, never pays or widens (`pay`, `forge`) and never
removes (`undo: "archive"`); only a `safe` kind may be granted. The kinds are checked against the whole table by
default, and against a partial list only when given.

```ts
function executorTableProblems(list: readonly ExecutorInfo[] = EXECUTORS, kinds: readonly RepairKindInfo[] = list === EXECUTORS ? REPAIR_KINDS : []): string[]
```

### export … <Badge type="info" text="re-export" />

The 0.2 name of `paramProblems` (core/runs/inputs.ts), kept as an alias.

```ts
export { paramProblems as runArgsProblems } from "./inputs";
```
