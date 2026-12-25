---
title: "core/runs/inputs.ts"
type: "reference"
outline: [2,3]
---

# `core/runs/inputs.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runs/inputs.ts"><code>core/runs/inputs.ts</code></a> · <code>npm run docs:gen</code></p>

What a step asks the owner before its executor runs (steps format 0.3, `Step.inputs`), and how the answers become the executor's arguments. Pure functions shared by the client, the server and the SDK; they never run anything. Secrets (AGENTS.md §2): a `secret` input has no default, no prefill, is never saved and never becomes an argument. `resolveArgs` leaves it out of `args` and only says which parameter it feeds (`secretParams`): the page sends the value once, in the body of the agreement, and the server hands it to the program by standard input. Nothing here reads a secret's value beyond its length, and no problem message ever repeats a value.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `INPUT_KINDS` <Badge type="info" text="const" />

```ts
const INPUT_KINDS = ["text", "choice", "email", "path", "time", "number", "boolean", "secret"] as const
```

### `InputKind` <Badge type="info" text="type" />

```ts
type InputKind = (typeof INPUT_KINDS)[number];
```

### `InputSource` <Badge type="info" text="interface" />

A page outside the app where a value is made: `https://`, no user, no port, 300 characters at most.

```ts
interface InputSource { url: string; how: Text }
```

### `SOURCE_URL_MAX` <Badge type="info" text="const" />

```ts
const SOURCE_URL_MAX = 300
```

### `sourceProblem` <Badge type="info" text="function" />

Why `get` is not a valid source, or null.

```ts
function sourceProblem(g: unknown): string | null
```

### `PlainInput` <Badge type="info" text="interface" />

A field the owner fills in; its value may be prefilled (`from`) and kept (`saves`).

```ts
interface PlainInput extends InputBase {
  kind: Exclude<InputKind, "secret">;
  default?: string | number | boolean;
  /** Prefill from an answer already given: "answers.<key of Save.answers>". */
  from?: string;
  /** Keep the value in Save.answers under this key ("answers.<key>"). */
  saves?: string;
  /** kind choice: the same shape as Step.choices. */
  choices?: Choice[];
  /** text: longest length (default 200, at most 2000); number: highest value. */
  max?: number;
  /** text: shortest length; number: lowest value. */
  min?: number;
  /** text: an anchored pattern (`^…$`), 200 characters at most. */
  pattern?: string;
  /** path: what must be there. */
  must?: "exist" | "dir" | "file";
  /** text: values refused although they fit (names kept for something else), and why, said under the field. */
  not?: NotList;
}
```

### `NotList` <Badge type="info" text="interface" />

Values a text input refuses, compared without case, and the sentence the field says when one is typed.

```ts
interface NotList { values: string[]; why: Text }
```

### `SecretInput` <Badge type="info" text="interface" />

A password, token, key or one-time code: a password field, never prefilled, never kept, never echoed.

```ts
interface SecretInput extends InputBase {
  kind: "secret";
  default?: never; from?: never; saves?: never; pattern?: never; choices?: never; must?: never; max?: never; min?: never; not?: never;
}
```

### `Input` <Badge type="info" text="type" />

```ts
type Input = PlainInput | SecretInput;
```

### `ArgValue` <Badge type="info" text="type" />

A value of `run.args`: a literal, the value of one of the step's inputs, or an answer already given.

```ts
type ArgValue = string | number | boolean | { input: string } | { answer: string };
```

### `INPUT_ID` <Badge type="info" text="const" />

```ts
const INPUT_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `ANSWER_REF` <Badge type="info" text="const" />

A key of Save.answers, as an input's `from`/`saves` and an `{answer}` reference write it.

```ts
const ANSWER_REF = /^answers\.[a-z0-9][a-z0-9.\-_/@]{0,119}$/
```

### `TEXT_MAX` <Badge type="info" text="const" />

```ts
const TEXT_MAX = 200
```

### `TEXT_CAP` <Badge type="info" text="const" />

```ts
const TEXT_CAP = 2000
```

### `SECRET_MAX` <Badge type="info" text="const" />

```ts
const SECRET_MAX = 4096
```

### `EMAIL_MAX` <Badge type="info" text="const" />

```ts
const EMAIL_MAX = 254
```

### `NOT_MAX` <Badge type="info" text="const" />

At most this many refused values (`not.values`), each at most TEXT_CAP characters.

```ts
const NOT_MAX = 64
```

### `NOT_PROBLEM` <Badge type="info" text="const" />

The core's words for a refused value (the page says the input's `not.why` instead).

```ts
const NOT_PROBLEM = "is kept for something else"
```

### `TIME` <Badge type="info" text="const" />

A time of the day, two digits for the hour (kind `time`): "07:00".

```ts
const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/
```

### `SECRETISH` <Badge type="info" text="const" />

A value that looks like a credential: the install script's detector (core/install/alta-os.ts), plus common token prefixes.

```ts
const SECRETISH = /(\bsk-[a-z0-9]|api[_-]?key|password|token=|secret=|\bghp_|\bxox[bp]-|-----BEGIN)/i
```

### `looksSecret` <Badge type="info" text="const" />

```ts
const looksSecret = (v: unknown) => …
```

### `CREDENTIAL` <Badge type="info" text="const" />

A value shaped like a credential itself (a key, a token, a private key), not a word about one: the test of a text a
person wrote (`prose`), which may well say "password" or "API key" ("add a password reset page").

```ts
const CREDENTIAL = /(\bsk-[A-Za-z0-9_-]{16,}|\bgh[pousr]_[A-Za-z0-9]{20,}|\bxox[abpr]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE …
```

### `looksCredential` <Badge type="info" text="const" />

```ts
const looksCredential = (v: unknown) => …
```

### `PROSE_CAP` <Badge type="info" text="const" />

The longest text of a `prose` argument.

```ts
const PROSE_CAP = 4000
```

### `isInputRef` <Badge type="info" text="const" />

```ts
const isInputRef = (v: unknown): v is { input: string } => …
```

### `isAnswerRef` <Badge type="info" text="const" />

```ts
const isAnswerRef = (v: unknown): v is { answer: string } => …
```

### `safePattern` <Badge type="info" text="function" />

An anchored pattern of 200 characters at most that compiles (else undefined).

```ts
function safePattern(p: string | undefined): RegExp | undefined
```

### `pathProblems` <Badge type="info" text="function" />

Problems of a path as typed: under `~/` or `/Volumes/`, no `..`. The server resolves it and checks `must`.

```ts
function pathProblems(v: unknown, what = "value"): string[]
```

### `inputProblems` <Badge type="info" text="function" />

Problems of the value given to one input (empty = acceptable). Never repeats the value.

```ts
function inputProblems(input: Input, value: unknown): string[]
```

### `paramProblems` <Badge type="info" text="function" />

Problems of the arguments given to an executor (its declared `args`; none when it declares no list). References
(`{input}`, `{answer}`) are accepted here as placeholders: `checkGame` checks them against the step's inputs, and
the server gets plain values from `resolveArgs`. A string that looks like a credential is refused everywhere.

```ts
function paramProblems(id: string, args: Record<string, unknown> | undefined): string[]
```

### `answerOf` <Badge type="info" text="function" />

The answer a reference ("answers.&lt;key&gt;") names. Save.answers keeps an answer under its whole key, as a choice step's
`saves` writes it ("answers.brief.time"); a key written without the prefix ("brief.time") is read too.

```ts
function answerOf(answers: Record<string, string>, ref: string): string | undefined
```

### `prefill` <Badge type="info" text="function" />

The value an input starts with: its `from` answer if given, else its default. Never for a secret.

```ts
function prefill(input: Input, answers: Record<string, string> = {}): string | number | boolean | undefined
```

### `Resolved` <Badge type="info" text="interface" />

```ts
interface Resolved {
  /** Plain values for `POST /api/runs/plan`: never a secret. */
  args: Record<string, string | number | boolean>;
  /** The secret inputs the agreement must carry (`POST /api/runs/run`, body `secrets`). */
  secretIds: string[];
  /** Which parameter each secret input feeds (parameter → input id). */
  secretParams: Record<string, string>;
  /** Values to keep in Save.answers (inputs with `saves`): key without "answers." → value. Never a secret. */
  saves: Record<string, string>;
  problems: string[];
}
```

### `resolveArgs` <Badge type="info" text="function" />

Replaces the references of a step's `run.args` (for this system) by the values typed in its form (`values`, by
input id) and the answers already given. A secret input is never read and never put in `args`.

```ts
function resolveArgs(step: Pick<Step, "run" | "inputs">, os: OS, values: Record<string, unknown>, answers: Record<string, string> = {}): Resolved
```
