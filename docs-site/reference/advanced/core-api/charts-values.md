---
title: "core/charts/values.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/values.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/values.ts"><code>core/charts/values.ts</code></a> · <code>npm run docs:gen</code></p>

Values of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §4): what the owner chooses at install, how a value is used elsewhere ("$&lt;id&gt;" as the whole string of a field) and the one-value conditions (`when`). Pure. A value is never a secret. There is no interpolation inside a string, no expression, no default operator, no loop.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `VALUE_KINDS` <Badge type="info" text="const" />

```ts
const VALUE_KINDS = ["text", "choice", "email", "path", "time", "number", "boolean"] as const
```

### `ValueKind` <Badge type="info" text="type" />

```ts
type ValueKind = (typeof VALUE_KINDS)[number];
```

### `VALUE_ID` <Badge type="info" text="const" />

```ts
const VALUE_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `ANSWER_KEYS` <Badge type="info" text="const" />

Keys of the engine's answers file a value may be prefilled from (`from: "answers.<key>"`).

```ts
const ANSWER_KEYS = ["slug", "language", "timezone", "display_name", "channel", "embeddings", "default_model"] as const
```

### `OWNER_KEYS` <Badge type="info" text="const" />

Keys of the owner profile (`from: "owner.<key>"`): `mind` and `channel` are the owner's default provider of each need kind.

```ts
const OWNER_KEYS = ["slug", "display_name", "language", "timezone", "mind", "channel"] as const
```

### `COMPUTER_KEYS` <Badge type="info" text="const" />

What a `suggest` may read of the computer (`computer.<key>`): the name of the account that is open on it.

```ts
const COMPUTER_KEYS = ["first_name", "full_name"] as const
```

### `Value` <Badge type="info" text="interface" />

```ts
interface Value {
  kind: ValueKind;
  label: Text;
  hint?: Text;
  required?: boolean;
  default?: string | number | boolean;
  /** Where the answer is read with no question, the first that has one: `answers.<key>`, `owner.<key>`, or
   * `values.<id>`, another value of the chart, made to fit this one (a short name from a full name, RFC 0018). */
  from?: string | string[];
  /** What the field starts with, the first that has an answer: `computer.<key>`, `answers.<key>` or `owner.<key>`. Still asked. */
  suggest?: string | string[];
  /** Names of this machine proposed under the field (RFC 0060): the folders of a tablet, named or the answer of a choice ("$target"); its agents. */
  ideas?: { folders: string } | { agents: true };
  min?: number; max?: number; pattern?: string;
  choices?: Choice[];
  /** Asked and kept only while another value has one of these answers (RFC 0058): the voice, once an audio is wanted.
   *  Else the chart runs as if it did not declare this value. */
  when?: { value: string; is: (string | boolean)[] };
}
```

### `ValueGroup` <Badge type="info" text="interface" />

Values shown together (RFC 0055): one screen when the chart is added (`ask`), one block of the chart's page, changed
in one go; `advanced`: a block kept apart, closed.

```ts
interface ValueGroup { id: string; title: Text; lead?: Text; values: string[]; ask?: true; advanced?: true }
```

### `MAX_GROUPS` <Badge type="info" text="const" />

```ts
const MAX_GROUPS = 12
```

### `TABLETS` <Badge type="info" text="const" />

The tablets whose folders `ideas.folders` proposes.

```ts
const TABLETS = ["remarkable", "ipad"] as const
```

### `ideasProblems` <Badge type="info" text="function" />

Problems of a value's `ideas`, against the chart's values.

```ts
function ideasProblems(v: Value, values: Record<string, Value>): string[]
```

### `groupProblems` <Badge type="info" text="function" />

Problems of a chart's `groups`, against its values.

```ts
function groupProblems(groups: unknown, values: Record<string, Value>): { field: string; msg: string }[]
```

### `When` <Badge type="info" text="type" />

A condition on one value, or on the provider a need is bound to (without `is`: bound to any provider, an optional
need not left out): absent, always.

```ts
type When = { value: string; is: (string | boolean)[] } | { need: string; is?: string[] };
```

### `needKey` <Badge type="info" text="const" />

The key of a need's binding in the chosen values ("need:mind" → "claude").

```ts
const needKey = (id: string) => …
```

### `refOf` <Badge type="info" text="const" />

The value id of a reference ("$hour" → "hour"), or undefined when the string is not one.

```ts
const refOf = (v: unknown): string | undefined => …
```

### `isRef` <Badge type="info" text="const" />

```ts
const isRef = (v: unknown) => …
```

### `fromsOf` <Badge type="info" text="const" />

The sources a value is read from, in order.

```ts
const fromsOf = (v: Value | undefined): string[] => …
```

### `valueSource` <Badge type="info" text="const" />

The value id a source names ("values.display-name" → "display-name"), or undefined.

```ts
const valueSource = (f: unknown): string | undefined => …
```

### `fitted` <Badge type="info" text="function" />

A text made to fit a value's rules, for a value read from another one: as it is, else its first word, else all of
it, in plain lowercase letters and digits, else the same with a 1 (a reserved word), else `owner`. Undefined when
none of them fits.

```ts
function fitted(id: string, v: Value, text: unknown): string | undefined
```

### `valueInput` <Badge type="info" text="function" />

The value as the input of a step (so a default is checked by the same rules as an owner's answer).

```ts
function valueInput(id: string, v: Value): PlainInput
```

### `suggestsOf` <Badge type="info" text="const" />

The sources a value's field is filled from, in order.

```ts
const suggestsOf = (v: Value | undefined): string[] => …
```

### `suggested` <Badge type="info" text="function" />

What the field of a value starts with on this machine: the first `suggest` that has an answer and passes the value's rules.

```ts
function suggested(id: string, v: Value, src: ValueSources = {}): unknown
```

### `valueProblems` <Badge type="info" text="function" />

Problems of one value declaration, each "values.&lt;id&gt;…: message (rule)".

```ts
function valueProblems(id: string, v: Value): { rule: string; field: string; msg: string }[]
```

### `valueFits` <Badge type="info" text="function" />

Does a value of this declaration fit an executor's parameter? A closed list takes a choice inside it.

```ts
function valueFits(v: Value, spec: ParamSpec): boolean
```

### `whenProblems` <Badge type="info" text="function" />

Problems of a `when` against the chart's values.

```ts
function whenProblems(at: string, w: unknown, values: Record<string, Value>, needs: Record<string, NeedOf> = {}): string[]
```

### `holds` <Badge type="info" text="function" />

Does a condition hold for the chosen values? Absent: always.

```ts
function holds(w: When | undefined, chosen: Record<string, unknown>): boolean
```

### `valueUsed` <Badge type="info" text="const" />

Is this value one the chart uses with these answers (its `when`)? `chosen`: the answers, defaults filled.

```ts
const valueUsed = (v: Value | undefined, chosen: Record<string, unknown>): boolean => …
```

### `withDefaults` <Badge type="info" text="function" />

The chosen values with each value's default where nothing was chosen; a value another answer leaves out (`when`) has none.

```ts
function withDefaults(values: Record<string, Value> | undefined, chosen: Record<string, unknown> = {}): Record<string, unknown>
```

### `revisedValues` <Badge type="info" text="function" />

The values of a new revision of a chart already added: `withDefaults`, and an optional value never answered is kept
empty, as when its step is left out. Changing one setting, or an update, asks nothing the add went without.

```ts
function revisedValues(values: Record<string, Value> | undefined, chosen: Record<string, unknown> = {}): Record<string, unknown>
```

### `resolveRefs` <Badge type="info" text="function" />

An argument table with every "$&lt;id&gt;" replaced by the chosen value, and every "need:&lt;id&gt;" by the engine's word of the
provider that need is bound to (claude, codex, local, telegram, none); undefined when nothing was chosen.

```ts
function resolveRefs<T extends Record<string, unknown>>(args: T | undefined, chosen: Record<string, unknown>): Record<string, unknown>
```

### `ValueSources` <Badge type="info" text="interface" />

What `from` reads: the engine's answers file (`answers.<key>`) and the owner profile (`owner.<key>`); `suggest` reads the
 computer too (`computer.<key>`).

```ts
interface ValueSources { answers?: Record<string, unknown>; owner?: Record<string, unknown>; computer?: Record<string, unknown> }
```

### `prefilled` <Badge type="info" text="function" />

The values answered without a question on this machine: each value whose `from` names an answer that is there and
passes the value's rules, else its `default` (RFC 0003 §2, alta-chart §4: written at the consent, shown with
"change"). Never a secret (a value never is one).

```ts
function prefilled(values: Record<string, Value> | undefined, src: ValueSources = {}, given: Record<string, unknown> = {}): Record<string, unknown>
```

### `afterAnswer` <Badge type="info" text="function" />

The chart's values after one answer: the values made from it (`from: "values.<id>"`) are made with it, or again when
they still are what the answer before had made. One the owner answered on its own stays; one this answer leaves out
(`when`) goes.

```ts
function afterAnswer(values: Record<string, Value> | undefined, before: Record<string, unknown>, id: string, answer: unknown): Record<string, unknown>
```

### `answerProblems` <Badge type="info" text="function" />

Problems of one answer to one value of a chart (a value step, the check `chart { id, value }`); never echoes it.

```ts
function answerProblems(values: Record<string, Value> | undefined, id: string, x: unknown): string[]
```

### `chosenProblems` <Badge type="info" text="function" />

Problems of the owner's values given at install (the release's `values`): every id known, every value as its input
would take it, every required value there (after defaults). Never echoes a value back.

```ts
function chosenProblems(values: Record<string, Value> | undefined, chosen: Record<string, unknown>): string[]
```
