---
title: "core/steps/step.ts"
type: "reference"
outline: [2,3]
---

# `core/steps/step.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/steps/step.ts"><code>core/steps/step.ts</code></a> · <code>npm run docs:gen</code></p>

Steps, what a chart's install plan, or any file that holds steps, asks of the owner, one at a time. A step is a kind, its words, where it exists (os, arch, host), what proves it (`check`), what it asks (`choices`, `inputs`), what it runs (an executor of the closed list, `run`) and what it needs of the machine (`resources`). `checkStep` holds the rules of a step, said under the id of what holds it (the uid of the list of steps). The protocol's step kinds are STEP_KINDS. An app adds the kinds only it can play (a step its renderer draws, with a field of its own and the proof that comes with it) with `registerStepKind`, in code, at its composition points (RFC 0009), as it adds its check types (RFC 0008): never from a file. `alta lint` refuses a kind that neither the protocol nor a registered app knows (rule `step.kind`); when an entry announced that an app of its package adds it (`announceStepKinds`), the message names that entry.

**Standards that cite this file**: [Resources: what a step, a choice or an executor needs of the machine](/reference/advanced/specs/resources) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### export … <Badge type="info" text="re-export" />

```ts
export type { ArgValue, Input, InputKind } from "../runs/inputs";
```

### export … <Badge type="info" text="re-export" />

```ts
export type { OS } from "../platform/platform";
```

### `RunSpec` <Badge type="info" text="interface" />

An executor of the closed list and its arguments: literals, or (0.3) `{ input }` and `{ answer }` references.

```ts
interface RunSpec { do: string; args?: Record<string, ArgValue> }
```

### `HUMAN_REASONS` <Badge type="info" text="const" />

Why a step stays with the owner (0.3, required on a manual step).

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
  /** Shown there but cannot be picked, with the reason said to the owner. With no `host` (a generated step only), everywhere. */
  off?: { host?: HostCond; why: Text };
  /**
   * What it needs of the machine (core/platform/resources.ts): greyed where the server measured less, with the reason
   * that names what is missing. A resource not measured is never refused. `off` comes first when both hold.
   */
  resources?: Resources;
  /** One sentence under the label: what this choice promises. */
  hint?: Text;
  /** Shown with a "Recommended" tag. */
  recommended?: boolean;
  /** Announced, not ready yet: shown greyed with "Soon" on every host, never picked, its answer refused (RFC 0018). */
  soon?: boolean;
  /**
   * The icon beside the label: a name the renderer knows (a product's mark), lower-case letters, digits and dashes.
   * A name it does not know shows the first letter of the label (RFC 0018).
   */
  icon?: string;
}
```

### `CHOICE_ICON` <Badge type="info" text="const" />

The form of a choice's `icon`.

```ts
const CHOICE_ICON = /^[a-z][a-z0-9-]{0,31}$/
```

### `SOON` <Badge type="info" text="const" />

What a choice announced for later says.

```ts
const SOON: Text
```

### `Step` <Badge type="info" text="interface" />

```ts
interface Step {
  id: string;
  /** The kinds of the standard, or a kind an app registers (`registerStepKind`) or its renderer draws. */
  kind: "manual" | "choice" | "check" | "action" | "command" | "link" | (string & {});
  title: Text;
  hint?: Text;
  /** 0.3: the verb on the button that does the step's `run`, one to three words; before the executor's own. */
  cta?: Text;
  /** 0.3: the one sentence under the step's title in a brief view (what it does for the owner); before the executor's. */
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
  /** An action of the closed list of executors; never run without a plan card (unless it changes nothing). */
  run?: PerOS<RunSpec> | null;
  /** 0.3: what the step asks the owner before its `run` (a form in the plan card). */
  inputs?: Input[] | null;
  /**
   * What it needs of the machine, with those of the executor it runs (core/platform/resources.ts): where the server
   * measured less, the step says what is missing instead of its "Do it". Never hides it, never proves it.
   */
  resources?: Resources | null;
  /** 0.3: why only the owner can do this step. Required on a manual step. */
  human?: HumanReason | null;
  /** 0.3: the id of another step of the same list whose proof proves this one too. */
  provenBy?: string | null;
  /**
   * 0.3, set by the install plan on a step generated from a chart only (RFC 0003 §4, §6): the selector it comes with
   * (`consent`, `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`). An app's content may name them.
   */
  selector?: string | null;
}
```

### `choiceLookProblems` <Badge type="info" text="function" />

Problems of a choice's `soon` and `icon` (RFC 0018), the same in every format with choices.

```ts
function choiceLookProblems(c: Choice): string[]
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

The step kinds of the protocol. A file an author writes uses one of these or a kind a registered app adds (`alta
lint`, rule `step.kind`); a renderer may also draw a kind of its own, so `checkStep` only checks the format of an
unknown kind.

```ts
const STEP_KINDS = ["manual", "choice", "check", "action", "command", "link"] as const
```

### `AppStepKind` <Badge type="info" text="interface" />

A step kind an app adds (RFC 0009): a step only that app plays, such as one its renderer draws. Registered in code by
the app's composition points (`registerStepKind`), never by a file. A chart's install plan never builds one.

```ts
interface AppStepKind {
  kind: string;
  /** The app's id, dotted lower-case words (an extension id, core/charts/extensions.ts): `acme.notes`. */
  app: string;
  /** The module that registers it, named when a step of this kind is met where it is not registered. */
  entry: string;
  /** The field of a step that belongs to this kind (`acme.notes`'s `note`): refused on a step of another kind. */
  field?: string;
  /** The problems of one step of this kind (its field rules), each written `<at>: …`. */
  problems?(at: string, s: Step): string[];
  /** What proves a step of this kind that has no `check` of its own: a check of the same app (RFC 0008). */
  proof?: Check;
}
```

### `registerStepKind` <Badge type="info" text="function" />

Registers an app's step kind (its composition points do: the server, the client, the SDK). A second registration of
 the same kind by the same app replaces it; a protocol kind, or one another app registered, is refused.

```ts
function registerStepKind(def: AppStepKind): void
```

### `unregisterStepKind` <Badge type="info" text="function" />

Removes a registered step kind (tests).

```ts
function unregisterStepKind(kind: string): void
```

### `registeredStepKinds` <Badge type="info" text="const" />

The step kinds the apps registered here.

```ts
const registeredStepKinds = (): readonly AppStepKind[] => …
```

### `appStepKind` <Badge type="info" text="const" />

The registered app step kind of that name, or undefined (a protocol kind, or unknown here).

```ts
const appStepKind = (kind: string): AppStepKind | undefined => …
```

### `stepKindIds` <Badge type="info" text="const" />

Every step kind known here: the protocol's, then the registered apps'.

```ts
const stepKindIds = (): string[] => …
```

### `isStepKind` <Badge type="info" text="const" />

Whether a step kind is known here (the protocol's, or a registered app's).

```ts
const isStepKind = (kind: string): boolean => …
```

### `announceStepKinds` <Badge type="info" text="function" />

Says which entry registers an app's step kinds, before (or without) importing it: a package that ships the app
announces them, so that a step of such a kind met where the app is not registered is refused with the entry to
import. Announcing changes nothing else: the kind stays unknown until the app registers it.

```ts
function announceStepKinds(app: string, entry: string, kinds: readonly string[]): void
```

### `stepKindProblem` <Badge type="info" text="function" />

Why a step kind is refused (rule `step.kind`): unknown, or an app's that is not registered (and the entry that
 registers it). Empty for a kind known here.

```ts
function stepKindProblem(kind: string): string
```

### `stepProof` <Badge type="info" text="const" />

What proves a step: its own `check`, else the proof its app's kind comes with, else nothing.

```ts
const stepProof = (s: Pick<Step, "kind" | "check">): Check | null => …
```

### `StepOwner` <Badge type="info" text="interface" />

What holds a step being checked (a list of steps): the id its problems are said under, the steps a `provenBy` may name, and
the support its per-OS tables are checked against before the branch's.

```ts
interface StepOwner { uid: string; steps: Step[]; support?: Support }
```

### `checkStep` <Badge type="info" text="function" />

Problems of one step (pushed to `p`), by the version of the steps format the file declares (`v`): its id and kind, where it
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
