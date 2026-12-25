---
title: "core/charts/bindings.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/bindings.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/bindings.ts"><code>core/charts/bindings.ts</code></a> · <code>npm run docs:gen</code></p>

A chart with its needs bound (docs/standards/alta-chart-extensions-0.2.md, "Needs"): what the install plan, the guard loop and the agent's files read once the owner's providers are known. The sign-ins, proofs and repairs of a provider come from its row of the closed table (core/charts/needs.ts), never from the chart; a chart that names "need:mind" never learns which provider it is. Pure: no disk, no network.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `ExpandOptions` <Badge type="info" text="interface" />

```ts
interface ExpandOptions {
  /**
   * Does this chart carry the alive proof and the repairs of a provider? Once per machine: the system chart (kind `system`)
   * carries those of the providers it binds; another chart carries only a provider it does not bind. Default: yes.
   */
  carries?: (provider: string) => boolean;
  /** The runtime the chart is bound to (alta-runtime §5), whose manifest `title` names it in a generated step. Default: the one `bindRuntime` picks with nothing known. */
  runtime?: string;
}
```

### `bindPartId` <Badge type="info" text="const" />

The id of the generated step that binds a need's provider into the runtime.

```ts
const bindPartId = (need: string) => …
```

### `bindPart` <Badge type="info" text="function" />

The generated part that binds a need's provider into the runtime (`runtime.bind`, alta-runtime §3 `bind`), for a
need whose provider `bindsRuntime` (every mind: Claude, ChatGPT, a model on this machine): after its sign-ins when it
has some, proven by the runtime thinking with the provider the need is bound to (`model { mind: "need:<id>" }`,
resolved by `expandChart`), so a new provider makes it a step to do again. "Connect {runtime} to the Claude
subscription": the runtime's name from its manifest, the rest from the provider's row. Undefined for any other need.
`primary` (RFC 0028 §4): only a system chart's bind makes the provider the runtime's default model, in its arguments
and its proof; another chart's lets the runtime think with the provider, its default unchanged. A system chart's
channel need bound to a channel whose owner is known (RFC 0041) gives the runtime's default destination: after its
last sign-in, "Send automatic messages on Telegram", proven by `channel { id: "need:<id>", state: "default" }`.

```ts
function bindPart(b: Binding, runtime?: string, after?: string, waits: string[] = [], primary = false): ChartPart | undefined
```

### `MAIN_PART_ID` <Badge type="info" text="const" />

The id of the part a system chart's `main` generates (its step: `part-main`).

```ts
const MAIN_PART_ID = "main"
```

### `mainPart` <Badge type="info" text="function" />

The generated part of a system chart's `main` (alta-chart §9, "The main agent"): the bound runtime's `agent.render`
of its own main agent with its name only (executor `agent.render-main`), proven by `identity`, undone by giving the
name before back. `name` stays the chart's reference ("$name"), resolved from the chosen values like any part's
arguments; a Text is given in English. `requires` is `main.requires` as the chart writes it (the part that sets the
main agent up). Undefined when the chart describes no name, or already has a part `main`.

```ts
function mainPart(c: Chart): ChartPart | undefined
```

### `withMainPart` <Badge type="info" text="function" />

The chart's own parts with its generated part `main` (kind system) placed right after the last part it requires,
else at the end: the parts `partOrder` and `expandChart` order.

```ts
function withMainPart(c: Chart): ChartPart[]
```

### `connects` <Badge type="info" text="function" />

Does a binding still need its provider connected (a sign-in step)?

```ts
function connects(b: Binding): boolean
```

### `allOf` <Badge type="info" text="function" />

One check that holds when each of `list` holds: none is undefined, one is that check, more is `all { of }` (an
`all` among them gives its own checks: a list is never nested). What a chart could have written itself.

```ts
function allOf(list: Check[]): Check | undefined
```

### `boundProof` <Badge type="info" text="function" />

A proof of the chart with its needs bound: `need { id }` becomes the provider's own proof; a `"need:<id>"` argument
becomes the id of the provider the need is bound to (`model { mind: "need:mind" }` → `model { mind: "local" }`).
Undefined when a need it names has no provider (the proof does not apply). An `all` binds each of its checks and
keeps those that apply (none: undefined; one: that check).

```ts
function boundProof(c: Pick<Chart, "id">, bindings: Record<string, Binding>, k: Check): Check | undefined
```

### `withHeldChannels` <Badge type="info" text="function" />

The system chart with the channels the machine holds and no chart is bound to (RFC 0076): a WhatsApp linked for the
main agent alone answers people as any other, so its proof is read and it is started again when it gave up. Its proof
is the sign-in's own (somebody may still have to pair: no breakdown), its repair the one that needs nobody.

```ts
function withHeldChannels(c: Chart, held: readonly string[]): Chart
```

### `expandChart` <Badge type="info" text="function" />

The chart as installed with these bindings: each `need` proof becomes its provider's proof, `need:<id>` in a part's
`requires` becomes the provider's sign-in (when it must be connected), agents get the provider as a pinned channel,
the generated sign-ins, alive proofs and repairs are added. The needs stay: their services are generated from them.

```ts
function expandChart(c: Chart, bindings: Record<string, Binding>, o: ExpandOptions = {}): Chart
```

### `withBindings` <Badge type="info" text="const" />

The chosen values of a release with its bindings ("need:&lt;id&gt;" → provider).

```ts
const withBindings = (values: Record<string, unknown>, b: Record<string, Binding>) => …
```

### `bindingIds` <Badge type="info" text="const" />

Bindings as kept in a release record (need id → provider), and back.

```ts
const bindingIds = (b: Record<string, Binding>): Record<string, string> => …
```

### `recordedIds` <Badge type="info" text="const" />

What a release record keeps of its needs (alta-chart-extensions-0.2 §4): the provider of each bound need, and `none` for an
optional need the owner left unticked (rule 0), so that the steps, an upgrade and the guard leave it out too. A need
left out because nothing is connected keeps nothing: it is decided again when something is.

```ts
const recordedIds = (b: Record<string, Binding>): Record<string, string> => …
```
