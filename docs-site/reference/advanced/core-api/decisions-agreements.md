---
title: "core/decisions/agreements.ts"
type: "reference"
outline: [2,3]
---

# `core/decisions/agreements.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/decisions/agreements.ts"><code>core/decisions/agreements.ts</code></a> · <code>npm run docs:gen</code></p>

Standing agreements, alta.agreements/0.1 (docs/standards/alta-decisions-0.1.md §3, RFC 0022 §4): the owner's yes, given once, to one human `review` of one flow of one chart instance, within a count per window and until a date. It follows the rules of the repair grant (explicit, scoped, visible, revocable, logged: alta-chart-0.1 §13) and adds a space, a count and an end. The server writes `~/.config/alta/agreements.json` after the owner's gesture; this module says what the file may hold (`checkAgreements`), what an agreement may never answer (`agreementProblems`) and whether it may answer now (`agreementDue`). Pure: the flow, its approval, the uses and the time are parameters.

**Standards that cite this file**: [alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages](/reference/advanced/specs/alta-decisions-0.1)

## Exports

### `AGREEMENTS_SCHEMA` <Badge type="info" text="const" />

```ts
const AGREEMENTS_SCHEMA = "alta.agreements/0.1"
```

### `AGREEMENT_ANSWERS` <Badge type="info" text="const" />

The only answer an agreement gives.

```ts
const AGREEMENT_ANSWERS = ["yes"] as const
```

### `AGREEMENT_WINDOWS` <Badge type="info" text="const" />

The windows of a limit (closed), and their length.

```ts
const AGREEMENT_WINDOWS = ["1d", "7d", "30d"] as const
```

### `AgreementWindow` <Badge type="info" text="type" />

```ts
type AgreementWindow = (typeof AGREEMENT_WINDOWS)[number];
```

### `WINDOW_MS` <Badge type="info" text="const" />

```ts
const WINDOW_MS: Record<AgreementWindow, number>
```

### `MAX_AGREEMENT_USES` <Badge type="info" text="const" />

```ts
const MAX_AGREEMENT_USES = 20
```

### `MAX_AGREEMENT_DAYS` <Badge type="info" text="const" />

How long an agreement may last, from the time it is given.

```ts
const MAX_AGREEMENT_DAYS = 90
```

### `APPROVAL_DIGEST` <Badge type="info" text="const" />

The digest of a flow's approval: the sha256, in hex, of `approvalText` of the files the owner approved.

```ts
const APPROVAL_DIGEST = /^[0-9a-f]{64}$/
```

### `Agreement` <Badge type="info" text="interface" />

```ts
interface Agreement {
  id: string;
  /** With chart, it names the instance (RFC 0020 §3); absent: the machine scope. */
  space?: string;
  chart: string;
  flow: string;
  step: string;
  answer: "yes";
  limits: { uses: number; per: AgreementWindow };
  until: string;
  digest: string;
  givenAt: string;
}
```

### `Agreements` <Badge type="info" text="interface" />

```ts
interface Agreements { schema: typeof AGREEMENTS_SCHEMA; paused: boolean; agreements: Agreement[] }
```

### `approvalText` <Badge type="info" text="function" />

The text whose sha256 is a flow's approval digest: one line `<path> <sha256>` per file the owner approved
(alta-flow-0.1 §7, approvals.json), sorted by path. A new version of the flow, or any file approved again, changes it.

```ts
function approvalText(files: Readonly<Record<string, string>>): string
```

### `NEVER_UNDER_AGREEMENT` <Badge type="info" text="const" />

What can never be answered by an agreement, whatever its limits (alta-decisions-0.1 §3).

```ts
const NEVER_UNDER_AGREEMENT = [ "a step that is not a human review marked agreeable (a pick, files, a text, an unmarked review)", "a review whose run …
```

### `AgreementItem` <Badge type="info" text="interface" />

An item an agreement is asked to answer: its kind and, for a step, where it is.

```ts
interface AgreementItem {
  kind: DecisionKind;
  space?: string; chart?: string; flow?: string; step?: string;
  /** The step instance's round (1 the first time; more after a no sent the work back). */
  round?: number;
}
```

### `AgreementCase` <Badge type="info" text="interface" />

```ts
interface AgreementCase {
  agreement: Pick<Agreement, "space" | "chart" | "flow" | "step"> & { answer?: unknown };
  item: AgreementItem;
  /** The flow as it is on the machine now. Absent: the step and what follows it cannot be read, so it is refused. */
  flow?: Flow;
  /** What each service of the flow sent out when the owner approved it (`data` by service id). Absent: the flow's own. */
  approvedData?: Readonly<Record<string, readonly string[]>>;
  /** The instance still exists (a removed instance loses its agreements). Default true. */
  instance?: boolean;
}
```

### `agreementProblems` <Badge type="info" text="function" />

Why an agreement may not answer this item (empty: it may), at the give and at each use. The list of alta-chart-0.1
§13 ("What can never run under a grant") holds as it is; this adds what is a flow's own (NEVER_UNDER_AGREEMENT).

```ts
function agreementProblems(c: AgreementCase): string[]
```

### `usedInWindow` <Badge type="info" text="function" />

How many times an agreement answered in the window that ends now. `uses`: the times it answered (ISO dates).

```ts
function usedInWindow(a: Pick<Agreement, "limits">, uses: readonly string[], now: string): number
```

### `AgreementState` <Badge type="info" text="type" />

```ts
type AgreementState = { due: true; used: number } | { due: false; why: "paused" | "void" | "ended" | "over"; used: number };
```

### `agreementDue` <Badge type="info" text="function" />

May the agreement answer now? Not while all are `paused`; `void` once the flow's approval changed (a new version, a
file approved again); `ended` once `until` passed; `over` when it answered `uses` times in the last `per`: the item is
then asked as any other, nothing waits for the window to roll.

```ts
function agreementDue(a: Pick<Agreement, "limits" | "until" | "digest">, ctx: { uses: readonly string[]; now: string; digest: string; paused?: boolean }): AgreementState
```

### `AGREEMENTS_RULES` <Badge type="info" text="const" />

```ts
const AGREEMENTS_RULES = ["agreements.schema", "agreements.agreement", "agreements.digest"] as const
```

### `AgreementsRule` <Badge type="info" text="type" />

```ts
type AgreementsRule = (typeof AGREEMENTS_RULES)[number];
```

### `AgreementsProblem` <Badge type="info" text="interface" />

```ts
interface AgreementsProblem { rule: AgreementsRule; field: string; msg: string }
```

### `formatAgreementsProblem` <Badge type="info" text="const" />

```ts
const formatAgreementsProblem = (p: AgreementsProblem) => …
```

### `AgreementsEnv` <Badge type="info" text="interface" />

What the file is checked against on a machine: the flows of each instance as they are, with their approval digest.

```ts
interface AgreementsEnv {
  /** The flow of an instance and the digest of its approval now; undefined when the instance or the flow is unknown. */
  flowOf?: (space: string | undefined, chart: string, flow: string) => { flow: Flow; digest: string } | undefined;
}
```

### `agreementsProblems` <Badge type="info" text="function" />

Every problem of an agreements file (empty = valid). A file that has one is never used: every step is asked.

```ts
function agreementsProblems(doc: unknown, env: AgreementsEnv = {}): AgreementsProblem[]
```

### `checkAgreements` <Badge type="info" text="const" />

The problems of an agreements file, as `alta lint` and the server say them: "&lt;field&gt;: &lt;message&gt; (&lt;rule&gt;)".

```ts
const checkAgreements = (doc: unknown, env: AgreementsEnv = {}): string[] => …
```
