---
title: "core/steps/step.ts"
type: "reference"
outline: [2,3]
---

# `core/steps/step.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/steps/step.ts"><code>core/steps/step.ts</code></a> · <code>npm run docs:gen</code></p>

Steps, what a quest, a guide or a chart's install asks of the player, one at a time. A step is a kind, its words, where it exists (os, arch, host), what proves it (`check`), what it asks (`choices`, `inputs`), what it runs (an executor of the closed list, `run`) and what it needs of the machine (`resources`). `checkStep` holds the rules of a step, said under the id of what holds it (a quest's uid).

**Standards that cite this file**: [alta.game/0.3: steps that act, ask and say why](/reference/advanced/specs/alta-game-0.3) · [Resources: what a step, a choice or an executor needs of the machine](/reference/advanced/specs/resources) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### export … <Badge type="info" text="re-export" />

```ts
export type { ArgValue, Input, InputKind } from "../runs/inputs";
```

### export … <Badge type="info" text="re-export" />

```ts
export type { OS } from "../platform/platform";
```

### `MissionSpec` <Badge type="info" text="interface" />

Sending an agent: who goes, with which instructions, towards what on the map.

```ts
interface MissionSpec {
  agent?: string;            // default: the giver; "daemon" becomes "main" on the server
  brief: Text;               // prefilled instructions
  editable?: boolean;        // default true
  target?: string;           // entity id the orb goes to; default QuestDef.target, else the edge of the world
}
```

### `RunSpec` <Badge type="info" text="interface" />

An executor of the closed list and its arguments: literals, or (0.3) `{ input }` and `{ answer }` references.

```ts
interface RunSpec { do: string; args?: Record<string, ArgValue> }
```

### `HUMAN_REASONS` <Badge type="info" text="const" />

Why a step stays with the player (0.3, required on a manual step).

```ts
const HUMAN_REASONS = ["speak", "approve", "device", "external", "judge", "before"] as const
```

### `HumanReason` <Badge type="info" text="type" />

```ts
type HumanReason = (typeof HUMAN_REASONS)[number];
```

### `Choice` <Badge type="info" text="interface" />

One answer of a choice step (0.2 adds host, off, resources, hint, recommended; none of them changes the evaluation).

```ts
interface Choice {
  id: string; label: Text;
  /** Shown only there. */
  host?: HostCond;
  /** Shown there but cannot be picked, with the reason said to the player. */
  off?: { host: HostCond; why: Text };
  /**
   * What it needs of the machine (core/platform/resources.ts): greyed where the server measured less, with the reason
   * that names what is missing. A resource not measured is never refused. `off` comes first when both hold.
   */
  resources?: Resources;
  /** One sentence under the label: what this choice promises. */
  hint?: Text;
  /** Shown with a "Recommended" tag. */
  recommended?: boolean;
}
```

### `Step` <Badge type="info" text="interface" />

```ts
interface Step {
  id: string;
  /** The kinds of the standard, or a kind drawn by a client feature (registerStepKind); unknown, it renders as "action". */
  kind: "manual" | "choice" | "check" | "action" | "command" | "link" | "mission" | (string & {});
  title: Text;
  hint?: Text;
  /** 0.3: the verb on the button that does the step's `run`, one to three words; before the executor's own. */
  cta?: Text;
  /** 0.3: the one sentence under the step's title in a brief view (what it does for the player); before the executor's. */
  lead?: Text;
  os?: OS[] | null;
  arch?: Arch[] | null;
  /** Where this step exists (0.2): hidden elsewhere, like a step of another system. */
  host?: HostCond | null;
  optional?: boolean;
  check?: Check | null;
  choices?: Choice[] | null;
  saves?: string | null;
  cmd?: PerOS<string> | null;
  open?: PerOS<string> | null;
  ask?: Text;
  when?: { answer: string; equals: string } | null;
  agent?: string | null;
  mission?: MissionSpec | null;
  /** An action of the closed list of executors; never run without a plan card (unless it changes nothing). */
  run?: PerOS<RunSpec> | null;
  /** 0.3: what the step asks the player before its `run` (a form in the plan card). */
  inputs?: Input[] | null;
  /**
   * What it needs of the machine, with those of the executor it runs (core/platform/resources.ts): where the server
   * measured less, the step says what is missing instead of its "Do it". Never hides it, never proves it.
   */
  resources?: Resources | null;
  /** 0.3: why only the player can do this step. Required on a manual step. */
  human?: HumanReason | null;
  /** 0.3: the id of another step of the same quest whose proof proves this one too. */
  provenBy?: string | null;
  /**
   * 0.3, set by the game on a step generated from a chart only (RFC 0003 §4, §6): the selector it comes with
   * (`consent`, `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`). A `from` and a guide's `only` read it.
   */
  selector?: string | null;
}
```

### `choicesFor` <Badge type="info" text="function" />

The choices of a step on this host: those it shows, each with the reason it cannot be picked here (`off`).

```ts
function choicesFor(s: Step, host: Host | undefined): { choice: Choice; off?: Text }[]
```

### `stepResources` <Badge type="info" text="function" />

What a step needs of the machine: its own `resources` and those of the executor it runs on this system.

```ts
function stepResources(s: Step, os: OS): Resources | undefined
```

### `STEP_KINDS` <Badge type="info" text="const" />

The step kinds of the standard. A file an author writes uses one of these (`alta lint`, rule `step.kind`); the game
itself may also draw a kind a client feature registers (registerStepKind), so checkGame only checks the format.

```ts
const STEP_KINDS = ["manual", "choice", "check", "action", "command", "link", "mission"] as const
```

### `StepOwner` <Badge type="info" text="interface" />

What holds a step being checked (a quest): the id its problems are said under, the steps a `provenBy` may name, and
the support its per-OS tables are checked against before the branch's.

```ts
interface StepOwner { uid: string; steps: Step[]; support?: Support }
```

### `checkStep` <Badge type="info" text="function" />

Problems of one step (pushed to `p`), by the version of alta.game the file declares (`v`): its id and kind, where it
exists, its choices on every reference host, its check, its run, the 0.3 fields. `generated`: the step comes from a
chart (it may write a chart's values and carry a selector).

```ts
function checkStep(q: StepOwner, s: Step, p: string[], v = 0.3, branchSupport?: Support, generated = false)
```

### `CTA_MAX` <Badge type="info" text="const" />

The longest `cta` (a button) and `lead` (one sentence), in characters, in every language.

```ts
const CTA_MAX = 32
```

### `LEAD_MAX` <Badge type="info" text="const" />

The longest `cta` (a button) and `lead` (one sentence), in characters, in every language.

```ts
const LEAD_MAX = 200
```

### `command` <Badge type="info" text="function" />

```ts
function command(s: Step, os: OS): string | null
```
