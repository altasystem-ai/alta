---
title: "core/charts/risk.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/risk.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/risk.ts"><code>core/charts/risk.ts</code></a> · <code>npm run docs:gen</code></p>

The risk level of a chart (docs/standards/alta-chart-extensions-0.2.md §8, "Risk level"): computed from what the chart names, never declared by its author. Deterministic, because `capabilities` must already equal the capabilities of the executors the chart names (chart.capabilities) and the permissions are closed lists. Every reason is returned: the consent step and `alta verify` show them. Conservative: a `when` is ignored (what a chart may do with some values, it may do). Pure: no disk, no network.

**Standards that cite this file**: [alta.attestation/0.1: who signed which files of a chart](/reference/advanced/specs/alta-attestation-0.1) · [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `RiskLevel` <Badge type="info" text="type" />

```ts
type RiskLevel = "low" | "medium" | "high" | "critical";
```

### `RISK_LEVELS` <Badge type="info" text="const" />

```ts
const RISK_LEVELS: readonly RiskLevel[]
```

### `RISK_RULES` <Badge type="info" text="const" />

The rules, in the order they are checked. Ids are stable: the docs and the tests name them.

```ts
const RISK_RULES = [ { id: "risk.plugin-program", level: "critical" }, { id: "risk.exec", level: "high" }, { id: "risk.tools-floor", …
```

### `RiskRuleId` <Badge type="info" text="type" />

```ts
type RiskRuleId = (typeof RISK_RULES)[number]["id"];
```

### `RiskReason` <Badge type="info" text="interface" />

```ts
interface RiskReason { rule: RiskRuleId; level: RiskLevel; en: string; fr: string }
```

### `Risk` <Badge type="info" text="interface" />

```ts
interface Risk { level: RiskLevel; reasons: RiskReason[] }
```

### `RiskTables` <Badge type="info" text="interface" />

The tables the rules read (the defaults are the closed lists of this build; a test may give others).

```ts
interface RiskTables {
  toolsFloor?: readonly string[];
  netTools?: readonly string[];
  /** Is a repair kind one the owner may allow to run without being asked? */
  grantable?: (kind: unknown) => boolean;
  /** The capability of an executor id (default: the closed list, core/runs/executors.ts). */
  capOf?: (executor: unknown) => string | null | undefined;
}
```

### `riskOf` <Badge type="info" text="function" />

The risk level of a chart and every reason for it. `bindings` (need id → provider): the real case after binding,
for the consent step; absent, the worst case among each need's providers, for the catalogue. `connected`: the
providers already connected on the machine (their sign-in holds), whose sign-in the install does not ask again.

```ts
function riskOf(chart: Chart | Loose, tables: RiskTables = {}, bindings?: Record<string, string | undefined>, connected: readonly string[] = []): Risk
```

### `RISK_WORDS` <Badge type="info" text="const" />

The level in plain words, for the consent step.

```ts
const RISK_WORDS: Readonly<Record<RiskLevel, { en: string; fr: string }>>
```

### `riskLines` <Badge type="info" text="function" />

The lines of the consent step: the level, then one line per reason.

```ts
function riskLines(r: Risk): { en: string[]; fr: string[] }
```
