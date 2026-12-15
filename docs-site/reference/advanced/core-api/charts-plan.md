---
title: "core/charts/plan.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/plan.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/plan.ts"><code>core/charts/plan.ts</code></a> · <code>npm run docs:gen</code></p>

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1)

## Exports

### `projectCheck` <Badge type="info" text="function" />

A check of a project instance: `space` and `project` on each check that reads the instance (an `all`, each of its).

```ts
function projectCheck<K extends { type?: unknown }>(space: string | undefined, project: string | undefined, k: K): K
```

### `readyTitle` <Badge type="info" text="const" />

The title of the step `ready-<n>`: the chart's title, then which proof it is when the chart has several.

```ts
const readyTitle = (title: { en: string; fr: string }, n: number, of: number) => …
```

### `Installed` <Badge type="info" text="type" />

What a machine already has: the installed charts and their versions.

```ts
type Installed = Record<string, string>;
```

### `installability` <Badge type="info" text="function" />

Can this chart be installed here, and if not, why (a condition reason and one line). `setup`: the owner's setup on this machine (a need no provider fits greys it).

```ts
function installability(c: Chart, host: Host, setup?: Setup): { ok: true } | { ok: false; reason: ConditionReason; detail: string }
```

### `inverseOf` <Badge type="info" text="const" />

The undo of a part as another executor of the closed list, when there is one. 
 The executor that undoes a part's executor, when there is one (a removal's `undo-<id>`, an upgrade's `retire-<id>`).

```ts
const inverseOf = (executor: string): string | undefined => …
```

### `partTitle` <Badge type="info" text="function" />

A step title for a part, from its own title or from what its executor does. An automation is named by the title the
chart declares for it (`automations[].title`, found by the part's own `args.key`; `c`: the chart), its key otherwise.

```ts
function partTitle(p: ChartPart, args: Record<string, unknown>, undo = false, c?: Pick<Chart, "automations">): T2
```

### `signinTitle` <Badge type="info" text="function" />

```ts
function signinTitle(use: string, args: Record<string, unknown>, id: string): T2
```

### `partRefs` <Badge type="info" text="function" />

The needs and values a part waits for (RFC 0003 §3): those its `requires` and its `args` name, and those of what its
arguments name: the agent an `agent.create` makes (its model, channel, permissions, and the automations of that
agent), the automation an `automation.enable` turns on. In the chart's order of appearance.

```ts
function partRefs(c: Chart, p: ChartPart): { needs: string[]; values: string[] }
```

### `networkLines` <Badge type="info" text="function" />

What the chart needs of the network, as the consent step says it (and `alta template`): one line for the level, then
one row per online service that applies to these values. Empty for a content chart.

```ts
function networkLines(c: Chart, chosen: Record<string, unknown>): { en: string[]; fr: string[] }
```

### `agentSkillChecks` <Badge type="info" text="function" />

The skills a part gives to an agent, as checks (alta-chart §9, RFC 0027): for a part `agent.create`, one `skill {
name, agent }` per skill its agent gets for the chosen values (`agentSkills`: a skill whose `when` does not hold is
not wanted), unless the part's proofs already check it. They join the check of the part's step: a part that creates
an agent is done only when the agent has every skill it gets.

```ts
function agentSkillChecks(chart: Pick<Chart, "agents" | "skills">, p: Pick<ChartPart, "do" | "args" | "proof">, chosen: Record<string, unknown> = {}): Check[]
```

### `PlanOptions` <Badge type="info" text="interface" />

What the plan is computed for: the release, the machine, the owner's choices.

```ts
interface PlanOptions {
  /** The owner's values (the release's); defaults fill the rest. */
  values?: Record<string, unknown>;
  /** The charts installed on this machine, id → version. */
  installed?: Installed;
  /** The release went back to this version of the chart (`alta rollback`) from the version `from`: the plan has its
   *  `rollback` section. */
  rollback?: { from: string };
  /** The bindings of its needs (the release's, or computed by the caller); absent: `bind(chart, setup, host)`. */
  bindings?: Record<string, Binding>;
  /** The owner's defaults and connected providers, when `bindings` is absent. */
  setup?: Setup;
  host?: Host;
  /** Does this chart carry a provider's alive proof and repairs (see expandChart)? */
  carries?: (provider: string) => boolean;
  /** The runtime the chart is bound to (names it in a generated step; see expandChart). */
  runtime?: string;
  /** What a value's `from` reads (the engine's answers, the owner profile): such a value is answered at the consent. */
  sources?: ValueSources;
  /** The machine's repair policy (`repair` in system.toml, `auto` when absent): the consent says what runs by itself. */
  repairPolicy?: RepairPolicy;
  /**
   * How a need or value answered with no question offers its "change": `words` (default) writes "· change" in its
   * hint and in the consent's binding lines (`alta template`, a text renderer); `control` leaves the words out, for an
   * interface that draws a Change button on the done step (<alta-journey>; docs/ui/COMPONENTS.md).
   */
  change?: "words" | "control";
  /** What the consent of the agents' threads knows of the space it installs in (RFC 0023 §9): its peers now, the runtime without MCP. */
  threads?: ThreadsConsentOptions;
  /**
   * The objects this chart declares that another installed chart declares too, `<kind>:<id>` → that chart's id
   * (core/charts/owners.ts `sharedWith`): the removal leaves them in place, never undoing what another chart owns.
   */
  keep?: Readonly<Record<string, string>>;
  /** The folder of the archive where the removal of this instance copies its agents' workspaces, as shown to the owner
   *  (relative to the home, `~/.local/share/archive/<date>/alta-charts/<id>`): the removal's summary names it. */
  archive?: string;
  /** The space the chart is installed in (RFC 0020): the consent names it in what the chart reads of its knowledge; a
   *  space other than `default` goes in the `space` argument of the steps of its parts (their runtime names, §5). */
  space?: string;
  /** The project of a project instance (RFC 0029 §3): its checks read that instance (`space` and `project`), its part
   *  `project.kit` acts in that project's folder, and a generated step `project` proves the folder first. */
  project?: string;
  /** The parts of the revision this one replaces (an upgrade, a rollback) that this chart no longer has, generated
   *  parts included (an MCP server's `mcp-<id>`), with that revision's arguments: each one whose executor has an inverse
   *  becomes a step `retire-<id>` that takes away what it made (alta-chart §15, "An upgrade takes away a removed part"). */
  retired?: ChartPart[];
  /** The servers this chart declares with `share: "space"` that an instance of its space installed before it registered
   *  already (RFC 0020 §9, core/charts/owners.ts `sharedHeld`): each one's step proves it is there, with no secret asked. */
  sharedHeld?: readonly string[];
  /** The shared servers of its space this chart uses that no other instance declares or uses any more (RFC 0020 §9,
   *  core/charts/owners.ts `usedLast`): its removal takes each away (a step `undo-uses-<server>`, `mcp.remove`). */
  usedLast?: readonly string[];
  /** The settings of the runtime's `separation` this instance changed at its install, with their value before
   *  (`{ set: false }`: not set), when no other installed instance still needs them (alta-runtime §2.2a): its removal
   *  puts each back last (a step `undo-separate-<path>`: `runtime.config-set`, or `runtime.config-unset` when it was not set). */
  restore?: Readonly<Record<string, SettingBefore>>;
  /** The settings of the runtime's `separation` this instance needs that its removal leaves as they are (alta-runtime
   *  §2.2a), with why: `needed`, another installed instance still needs it; `unchanged`, this instance kept no value
   *  before (the setting already held that value at its install). The removal's summary says each one stays. */
  stays?: Readonly<Record<string, "needed" | "unchanged">>;
  /** The channel group of its space each channel need goes to (RFC 0020 §8, the release's `talk`): the provider's
   *  connection steps run for that group (`space`, `talk`), each proven by `channel { id, group }`. */
  talk?: Readonly<Record<string, string>>;
  /** The space blocks some chart of that space declares: a read of another block gets a line that says no chart fills it. */
  filledBlocks?: readonly string[];
}
```

### `NEED_TITLE` <Badge type="info" text="const" />

The title of a need step, by kind.

```ts
const NEED_TITLE: Readonly<Record<NeedKind, T2>>
```

### `answeredBinding` <Badge type="info" text="const" />

Is a binding answered with no question (rules 0, 3, 4, 4b of `bind`)? Rules 5 and 6 ask, preselected; so does an
optional need left out because none of its providers is connected (rule 2): unticked, the owner may tick it.

```ts
const answeredBinding = (b: Binding): boolean => …
```

### `needStep` <Badge type="info" text="function" />

The need step `need-<id>` (RFC 0003 §2): a choice whose ids are provider ids, words and resources from the provider
table. Answered with no question, it shows the binding and "change" when there is another candidate; asked, the
preselected provider comes first and is the recommended one. Proven by `chart { id, need }`.

```ts
function needStep(chartId: string, b: Binding, words = true): Step | undefined
```

### `valueStep` <Badge type="info" text="function" />

The value step `value-<id>` (RFC 0003 §2): a choice for a choice or a boolean value, else an action with no `run`
and one input; the answer goes to the release (`saves: "values.<id>"`), proven by `chart { id, value }`. `given`:
the answer already there (the release's, or what `from` fills): the step then shows it with "change".

```ts
function valueStep(chartId: string, id: string, v: Value, given?: unknown, words = true, idea?: unknown): Step
```

### `PlanSelector` <Badge type="info" text="type" />

What a generated install step comes with (RFC 0003 §4), carried by the step as `selector`: `consent` (the consent
and the `requires-<chart>` steps), `part:<id>`, `need:<id>` (its step, its provider's sign-ins and sites, its bind
into the runtime), `value:<id>` (its step, and `part-main` when the main agent's name references it), `signin:<id>`
(a sign-in of the chart's own `signins`), `ready` (every `ready-<n>`). What an app groups the steps by, and what
an app's own files name to render a part of the plan.

```ts
type PlanSelector = "consent" | "ready" | `part:${string}` | `need:${string}` | `value:${string}` | `signin:${string}`;
```

### `PlanSection` <Badge type="info" text="interface" />

One section of a plan, shown as one unit (an app's own section; a dashboard: a task list): its words and its steps.

```ts
interface PlanSection { title: Text; summary?: Text; steps: Step[] }
```

### `InstallPlan` <Badge type="info" text="interface" />

The install plan of a chart (alta-chart §15): its identity, then what each operation does, as ordered steps.
`install`: every step carries its `selector` (PlanSelector). `remove`: each part's undo, newest first (empty when no
part has one). `rollback`: only with `rollback` in the options, its consent then the install steps again.

```ts
interface InstallPlan {
  chart: string;
  version: string;
  title: Text;
  summary?: Text;
  install: PlanSection;
  remove: PlanSection;
  rollback?: PlanSection & { from: string };
}
```

### `PlanConsent` <Badge type="info" text="interface" />

The consent step of a chart's install (alta-chart §15), as data: its words, and what they are made of, so that any
renderer can show it its own way (`alta template` prints it). `text` is the step's hint, word for word: what the
chart asks for, each need and the provider bound to it, the risk level and its reasons, what it uses online, and
what repairs itself.

```ts
interface PlanConsent {
  title: T2;
  text: T2;
  /** What the chart asks for on this machine: its agents, sign-ins and services, counted. */
  asks: { en: string[]; fr: string[] };
  /** The risk level and its reasons, computed on the parts this install applies (core/charts/risk.ts). */
  risk: Risk;
  /** Each need, the provider it goes with (or why none fits), and its line of the step. */
  needs: { need: string; kind: string; status: string; provider?: string; candidates: string[]; optional: boolean }[];
  needLines: { en: string[]; fr: string[] };
  /** What the chart reaches online, with the choices made (core/charts/plan.ts networkLines). */
  online: { en: string[]; fr: string[] };
  /** What repairs itself and is reported, and what is always asked (RFC 0004 §5c). */
  repairs: { en: string[]; fr: string[] };
  /** The MCP servers it connects to the agents (§10a): what runs, from where, and the secrets each asks. */
  mcp: { en: string[]; fr: string[] };
  /** What its agents read, propose and write of the knowledge of the space (alta-knowledge-0.1 §3); empty when it declares none. */
  knowledge: { en: string[]; fr: string[] };
  /** Per agent that declares threads: whom it may ask, who may ask it, the work it takes (RFC 0023 §9). */
  threads: { en: string[]; fr: string[] };
}
```

### `planConsent` <Badge type="info" text="function" />

The consent of a chart's install, as data (PlanConsent): the same options as installPlan.

```ts
function planConsent(chart: Chart, o: PlanOptions = {}): PlanConsent
```

### `SettingBefore` <Badge type="info" text="interface" />

The install steps of a chart in the order of RFC 0003 §3 (each with its selector), and what the rest of the plan reads. 
 An automation's step names it by its key, the runtime's own name: `<space>--<key>` in a space other than default (RFC 0020 §5). 
 The value a setting of the runtime had before an instance changed it (alta-runtime §2.2a); never a secret.

```ts
interface SettingBefore { set: boolean; value?: unknown }
```

### `separateStepId` <Badge type="info" text="const" />

The install step that sets one setting of the runtime's `separation`: `separate-<path, its other characters as ->`.

```ts
const separateStepId = (path: string) => …
```

### `installPlan` <Badge type="info" text="function" />

The install plan of a chart (alta-chart §15): install, remove and, after `alta rollback`, rollback.

```ts
function installPlan(chart: Chart, o: PlanOptions = {}): InstallPlan
```

### `planProblems` <Badge type="info" text="function" />

The problems of a plan by the protocol's own step rules (`checkStep`, as steps generated from a chart): each step of
each section, said under `<chart>.<section>/<step id>`. Empty for every chart that passes `alta lint`, once its
values are answered (a part that runs with a value's answer waits for it: its value step comes first).

```ts
function planProblems(plan: InstallPlan): string[]
```

### `ChangeStep` <Badge type="info" text="interface" />

A step of the plan of a provider change: `again` when the current revision has it with another run or proof.

```ts
interface ChangeStep { id: string; title: T2; again: boolean }
```

### `ChangePlan` <Badge type="info" text="interface" />

The plan of a new revision that binds a need to another provider after the release is Ready (alta-chart §14, "A
provider changed after Ready"): the same version, files and values, other bindings. `line`: the consent line of the
new binding. `steps`: each step that runs something (a part, a sign-in, the bind into the runtime) whose run or proof
is not the same with the new bindings (`again`: its proof names the need, `part { inputs }` or `model { mind }`), or
that the new provider brings (its sign-ins). `widens`: what the new binding adds to what leaves the machine (§8,
"Widening"), and `services` those services. Pure: nothing is written, nothing runs.

```ts
interface ChangePlan { need: string; from?: string; to: string; line: T2; steps: ChangeStep[]; widens: string[]; services: ExternalService[] }
```

### `changePlan` <Badge type="info" text="function" />

```ts
function changePlan(chart: Chart, o: PlanOptions & { bindings: Record<string, Binding> }, next: Record<string, Binding>, need: string): ChangePlan
```
